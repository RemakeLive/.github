import { currentCommand, expired, readState } from './state.mjs'

const limit = 5
const profiles = new Map([
  ['stage-engine', null], // Assignment only. No labels, scaffold, quotas or automatic PR claims.
  ['remakelive-studio', 'TikTools-app'],
  ...['windrust', 'vizepress', 'nnnoiseless', 'remake-ui'].map(name => [name, name]),
])

async function manager(github, repo, username) {
  try {
    const { data } = await github.rest.repos.getCollaboratorPermissionLevel({ ...repo, username })
    return ['admin', 'maintain', 'write'].includes(data.permission) || data.role_name === 'triage'
  } catch (error) {
    if ([403, 404].includes(error.status)) return false
    throw error
  }
}

async function* closingIssues(github, repo, number) {
  let after = null
  do {
    const { repository } = await github.graphql(`query($owner:String!, $repo:String!, $number:Int!, $after:String) {
      repository(owner:$owner, name:$repo) {
        pullRequest(number:$number) {
          state closingIssuesReferences(first:100, after:$after) {
            nodes { number repository { nameWithOwner } }
            pageInfo { hasNextPage endCursor }
          }
        }
      }
    }`, { ...repo, number, after })
    if (repository.pullRequest?.state !== 'OPEN') return
    const { nodes, pageInfo } = repository.pullRequest.closingIssuesReferences
    for (const item of nodes) {
      if (item.repository.nameWithOwner === repo.owner + '/' + repo.repo) yield item.number
    }
    if (!pageInfo.hasNextPage) return
    after = pageInfo.endCursor
  } while (true)
}

const labels = issue => issue.labels.map(label => label.name ?? label)
const noRetry = { retries: 0 }

export async function run(event, payload, github, { now = Date.now(), log = console.log } = {}) {
  const { repository, issue, comment, pull_request: pull, action } = payload
  const repo = { owner: repository.owner.login, repo: repository.name }
  if (!profiles.has(repo.repo)) return {}
  const marker = profiles.get(repo.repo)
  const api = github.rest.issues
  const params = number => ({ ...repo, issue_number: number })
  const read = number => readState(github, repo, number, marker)
  const post = (number, body) => api.createComment({ ...params(number), body, request: noRetry })
  const list = filter => github.paginate.iterator(api.listForRepo, { ...repo, ...filter,
    state: 'open', sort: 'created', direction: 'asc', per_page: 100 })

  async function sync(number) {
    if (!marker) return
    const { data: current } = await api.get(params(number))
    if (current.pull_request || current.state !== 'open') return
    const claimed = current.assignees.length > 0 || (await read(number)).records.length > 0
    const wanted = claimed ? 'claimed' : 'unclaimed'
    const obsolete = claimed ? 'unclaimed' : 'claimed'
    const names = labels(current)
    if (!names.includes(wanted)) {
      try {
        await api.getLabel({ ...repo, name: wanted })
      } catch (error) {
        if (error.status !== 404) throw error
        try {
          await api.createLabel({ ...repo, name: wanted, color: claimed ? 'c5def5' : 'c2e0c6' })
        } catch (race) {
          if (race.status !== 422) throw race
        }
      }
      await api.addLabels({ ...params(number), labels: [wanted] })
    }
    if (names.includes(obsolete)) {
      try { await api.removeLabel({ ...params(number), name: obsolete }) }
      catch (error) { if (error.status !== 404) throw error }
    }
    return claimed
  }

  async function atLimit(user) {
    const seen = new Set()
    for (const filter of [{ assignee: user.login }, { assignee: 'none', labels: 'claimed' }]) {
      for await (const { data } of list(filter)) {
        for (const item of data) {
          if (item.pull_request) continue
          if (filter.labels && !(await read(item.number)).records.some(r => r.user.databaseId === user.id)) continue
          seen.add(item.number)
          if (seen.size >= limit) return true
        }
      }
    }
    return false
  }

  async function claim(number, user, automatic = false) {
    const state = await read(number)
    if (!state.open || !state.complete || (!automatic && !currentCommand(state, comment))) return
    const mine = state.records.find(r => r.user.databaseId === user.id)
    if (state.users.some(person => person.databaseId === user.id) || (automatic && mine)) {
      await sync(number)
      return true
    }
    if (state.users.length || (state.records.length && !mine)) {
      if (marker && !automatic) await post(number, 'This issue is already claimed.')
      return
    }
    if (marker && !mine && await atLimit(user)) {
      await post(automatic ? pull.number : number,
        '@' + user.login + ', you have five open claims. Use `/unclaim` on one before claiming more.')
      return 'limit'
    }
    // Counting reservations may require multiple requests. Never replace a
    // contributor who took the issue while this command was waiting.
    const fresh = await read(number)
    if (!fresh.open || !fresh.complete || fresh.users.length || fresh.records[0]?.id !== mine?.id ||
        (!automatic && !currentCommand(fresh, comment))) return
    let assigned = false
    try {
      const { data } = await api.addAssignees({ ...params(number), assignees: [user.login], request: noRetry })
      assigned = data.assignees.some(person => person.id === user.id)
    } catch (error) {
      if (!marker || error.status !== 422) throw error
    }
    if (!assigned) {
      if (!marker) throw Error('GitHub did not assign the commenter')
      if (!mine) await post(number, '<!-- ' + marker + '-claim:' + user.id + ' -->\nClaimed by @' +
        user.login + '. Retry assignment with `/claim` or release with `/unclaim`. The reservation lasts 48 hours.')
    } else if (!mine) {
      // Bind the receipt to this Actions assignment, never a later manual one.
      const updated = await read(number)
      const assignment = updated.history.findLast(e => e.assignee?.databaseId === user.id)
      if (assignment?.__typename === 'AssignedEvent' && assignment.actor?.__typename === 'Bot' &&
          assignment.actor.login === 'github-actions') {
        await post(number, '<!-- remakelive-claim:v1:' + assignment.id + ' -->\nClaimed for 48 hours.' +
          ' Open linked work protects the claim. Comment `/unclaim` to release.')
      }
    }
    await sync(number)
    return true
  }

  async function release(number, record, automatic) {
    // Cron and commands share one repository queue. Revalidate event ID,
    // eligibility, current login and PR links immediately before writing.
    const latest = await read(number)
    if (!latest.open || !latest.complete) return false
    if (!automatic && !currentCommand(latest, comment, record)) return false
    const current = automatic ? expired(latest, now) : latest.records.find(r => r.id === record.id)
    if (!current || current.id !== record.id || current.user.databaseId !== record.user.databaseId) return false
    if (current.user.login) {
      const { data } = await api.removeAssignees({ ...params(number), assignees: [current.user.login], request: noRetry })
      if (data.assignees.some(user => user.id === current.user.databaseId)) throw Error('Assignee still present')
    }
    if (current.reservation) {
      try { await api.deleteComment({ ...repo, comment_id: current.reservation, request: noRetry }) }
      catch (error) { if (error.status !== 404) throw error }
    }
    await sync(number)
    return true
  }

  if (event === 'schedule' || event === 'workflow_dispatch') {
    const dry = event === 'workflow_dispatch'
    const candidates = []
    // Finish pagination before changing assignments or labels.
    for await (const { data } of list({})) {
      for (const item of data) {
        if (!item.pull_request && (item.assignees.length || (marker && labels(item).includes('claimed'))))
          candidates.push(item.number)
      }
    }
    const released = []
    for (const number of candidates) {
      const record = expired(await read(number), now)
      if (record && (dry || await release(number, record, true))) {
        released.push(number)
        log((dry ? 'Would release #' : 'Released #') + number + ' accepted ' + record.since)
      }
    }
    return { dry, released }
  }

  if (event === 'pull_request' && marker && ['opened', 'edited'].includes(action) &&
      pull?.user?.type === 'User' && pull.base.ref === repository.default_branch &&
      pull.head.repo?.full_name === repository.full_name) {
    for await (const number of closingIssues(github, repo, pull.number)) {
      if (await claim(number, pull.user, true) === 'limit') break
    }
    return {}
  }
  if (!issue || issue.pull_request || issue.state !== 'open') return {}
  const number = issue.number
  if (event === 'issues' && marker && ['opened', 'reopened', 'assigned', 'unassigned'].includes(action)) {
    if (await sync(number) && action === 'assigned') return { scaffoldIssue: number }
    return {}
  }
  if (event !== 'issue_comment' || action !== 'created' || comment?.user?.type !== 'User') return {}
  if (now - Date.parse(comment.created_at) > 3600000) return {}
  const command = comment.body.trim()
  if (command === '/claim') {
    if (await claim(number, comment.user) === true && marker) return { scaffoldIssue: number }
  } else if (command === '/unclaim') {
    const state = await read(number)
    if (!state.open || !currentCommand(state, comment)) return {}
    const mine = state.records.find(r => r.user.databaseId === comment.user.id)
    if (mine) await release(number, mine, false)
    else if (marker && state.records.length === 1 && await manager(github, repo, comment.user.login)) {
      await release(number, state.records[0], false)
    }
  }
  return {}
}
