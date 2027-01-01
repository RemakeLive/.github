// Use the assignment event, not Issue.updatedAt (which also moves on labels,
// comments and unrelated edits). The REST events API can report the assignee
// as actor. GraphQL identifies the GitHub Actions bot on assigned events.
export const lifetime = 48 * 60 * 60 * 1000
export const query = `query ClaimState($owner: String!, $repo: String!, $number: Int!, $before: String) {
  repository(owner: $owner, name: $repo) {
    issue(number: $number) {
      state number
      assignees(first: 10) { totalCount nodes { login databaseId } }
      closedByPullRequestsReferences(first: 20, includeClosedPrs: false) {
        pageInfo { hasNextPage }
        nodes {
          state isDraft changedFiles headRefName author { login __typename }
          commits(first: 1) { totalCount nodes { commit { messageHeadline } } }
        }
      }
      timelineItems(last: 100, before: $before, itemTypes: [
        ASSIGNED_EVENT, UNASSIGNED_EVENT, ISSUE_COMMENT, CLOSED_EVENT, REOPENED_EVENT
      ]) {
        pageInfo { hasPreviousPage startCursor }
        nodes {
          __typename
          ... on AssignedEvent {
            id createdAt actor { login __typename }
            assignee { ... on User { databaseId } }
          }
          ... on UnassignedEvent { id createdAt assignee { ... on User { databaseId } } }
          ... on ClosedEvent { id createdAt }
          ... on ReopenedEvent { id createdAt }
          ... on IssueComment {
            id databaseId createdAt lastEditedAt body
            author { login __typename ... on User { databaseId } }
          }
        }
      }
    }
  }
}`

const actions = actor => actor?.__typename === 'Bot' && actor.login === 'github-actions'
const lifecycle = event => ['ClosedEvent', 'ReopenedEvent'].includes(event.__typename)
const assignment = event => ['AssignedEvent', 'UnassignedEvent'].includes(event.__typename)
const isCommand = event => event.__typename === 'IssueComment' && !event.lastEditedAt &&
  event.author?.__typename === 'User' && ['/claim', '/unclaim'].includes(event.body.trim())

// An untouched draft produced by scaffold-issue.sh is not evidence of work.
// Protect real drafts too, including changes made to an automatic scaffold.
function untouched(pr, number) {
  return actions(pr.author) && pr.isDraft && pr.changedFiles === 0 &&
    pr.headRefName === 'issue-' + number && pr.commits.totalCount === 1 &&
    pr.commits.nodes[0]?.commit.messageHeadline === 'chore: start work on #' + number
}

export function inspect(issue, history, marker) {
  const users = issue.assignees.nodes
  const links = issue.closedByPullRequestsReferences
  const protectedPR = links.pageInfo.hasNextPage ||
    links.nodes.some(pr => pr.state === 'OPEN' && !untouched(pr, issue.number))
  const boundary = history.findLastIndex(lifecycle)
  const reservation = marker && history.findLast(event =>
    event.__typename === 'IssueComment' && actions(event.author) && !event.lastEditedAt &&
    event.body.startsWith('<!-- ' + marker + '-claim:'))
  const owner = reservation && Number(/^\s*<!-- [\w-]+-claim:(\d+) -->/.exec(reservation.body)?.[1])
  const records = []
  for (const user of users) {
    const position = history.findLastIndex(e => assignment(e) && e.assignee?.databaseId === user.databaseId)
    const event = history[position]
    if (event?.__typename !== 'AssignedEvent' || !actions(event.actor)) continue
    // The six callers also have historical assignments with no receipt.
    // Require the user's standalone command in this assignment generation,
    // or a bot receipt tied to the exact assignment event for new claims.
    const prior = history.slice(0, position)
    const command = prior.findLast(e => isCommand(e) && e.author.databaseId === user.databaseId)
    const accepted = command?.body.trim() === '/claim' &&
      prior.lastIndexOf(command) > prior.findLastIndex(e => lifecycle(e) || assignment(e)) &&
      Date.parse(event.createdAt) - Date.parse(command.createdAt) <= 3600000
    const receipt = history.slice(position + 1).some(e => actions(e.author) && !e.lastEditedAt &&
      e.body.startsWith('<!-- remakelive-claim:v1:' + event.id + ' -->'))
    if (!accepted && !receipt) continue
    const retry = owner === user.databaseId && history.indexOf(reservation) < position &&
      history.indexOf(reservation) > prior.findLastIndex(e => lifecycle(e) || assignment(e))
    records.push({ id: event.id, user, since: retry ? reservation.createdAt : event.createdAt,
      reservation: retry ? reservation.databaseId : undefined, current: position > boundary })
  }
  if (owner && !users.length && history.indexOf(reservation) > history.findLastIndex(assignment)) {
    records.push({ id: reservation.id, user: { databaseId: owner }, since: reservation.createdAt,
      reservation: reservation.databaseId, current: history.indexOf(reservation) > boundary })
  }
  return { users, history, records, protectedPR, open: issue.state === 'OPEN',
    complete: users.length === issue.assignees.totalCount }
}

export async function readState(github, repo, number, marker) {
  let before = null, latest
  const history = []
  do {
    const { repository } = await github.graphql(query, { ...repo, number, before })
    const issue = repository.issue
    if (!issue || issue.number !== number) throw Error('Issue unavailable')
    latest ??= issue
    const { nodes, pageInfo } = issue.timelineItems
    if (nodes.some(node => !node)) throw Error('Incomplete issue timeline')
    history.unshift(...nodes)
    if (!pageInfo.hasPreviousPage) break
    before = pageInfo.startCursor
    if (!before) throw Error('Missing timeline cursor')
  } while (true)
  return inspect(latest, history, marker)
}

export function currentCommand(state, comment, record) {
  const newest = state.history.findLast(e => isCommand(e) && e.author.databaseId === comment.user.id)
  if (!newest || newest.databaseId !== comment.id || newest.author.login !== comment.user.login ||
      newest.body.trim() !== comment.body.trim()) return false
  if (record && state.history.indexOf(newest) <= state.history.findLastIndex(e => e.id === record.id)) return false
  return state.history.indexOf(newest) > state.history.findLastIndex(e =>
    lifecycle(e) || (assignment(e) && e.assignee?.databaseId === comment.user.id))
}

export function expired(state, now) {
  if (!state.open || !state.complete || state.protectedPR ||
      state.records.length !== 1) return
  const [record] = state.records
  if (record.current && now >= Date.parse(record.since) + lifetime) return record
}
