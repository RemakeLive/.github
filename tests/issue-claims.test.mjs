import test from 'node:test'
import assert from 'node:assert/strict'
import { run } from '../issue-claims/index.mjs'
import { lifetime, readState } from '../issue-claims/state.mjs'

const start = Date.parse('2026-12-29T14:46:19Z')
const at = offset => new Date(start + offset).toISOString()
const bot = { __typename: 'Bot', login: 'github-actions' }
const person = id => ({ id, databaseId: id, login: 'user' + id, __typename: 'User', type: 'User' })
const user = person(12), other = person(13)
const assignment = (who = user, actor = bot, offset = 0) => ({
  __typename: 'AssignedEvent', id: 'event-' + who.id + '-' + offset,
  assignee: who, actor, createdAt: at(offset),
})

function fixture(name = 'stage-engine') {
  const repository = { owner: { login: 'RemakeLive' }, name, full_name: 'RemakeLive/' + name, default_branch: 'main' }
  const history = [], writes = [], links = []
  const issue = { number: 23, state: 'open', labels: [], assignees: [] }
  const payload = { repository, issue, action: 'created' }
  let serial = 0, reads = 0
  function comment(body, author = user, offset = -14000) {
    const id = ++serial
    history.push({ __typename: 'IssueComment', id: 'comment-' + id, databaseId: id, body, author, createdAt: at(offset) })
    return { id, body, user: author, created_at: at(offset) }
  }
  function claimed() {
    comment('/claim')
    history.push(assignment())
    issue.assignees = [user]
    issue.labels = ['claimed']
  }
  const api = {
    get: () => ({ data: issue }),
    getLabel: () => ({}),
    addLabels({ labels }) { issue.labels.push(...labels) },
    removeLabel({ name }) { issue.labels = issue.labels.filter(l => l !== name) },
    listForRepo: 'list',
    createComment({ body }) { writes.push('comment'); comment(body, bot, 0) },
    deleteComment({ comment_id }) {
      writes.push('delete')
      history.splice(history.findIndex(e => e.databaseId === comment_id), 1)
    },
    addAssignees({ assignees }) {
      assert.deepEqual(assignees, [user.login])
      writes.push('assign')
      if (!env.ineligible) {
        issue.assignees.push(user)
        history.push(assignment(user, bot, env.offset ?? 0))
      }
      return { data: issue }
    },
    removeAssignees({ assignees }) {
      assert.deepEqual(assignees, [user.login])
      writes.push('release')
      issue.assignees = issue.assignees.filter(u => u.id !== user.id)
      history.push({ __typename: 'UnassignedEvent', id: 'removed', assignee: user, createdAt: at(lifetime) })
      return { data: issue }
    },
  }
  const github = {
    rest: { issues: api, repos: { getCollaboratorPermissionLevel: () => ({ data: env.permission ?? {} }) } },
    paginate: { async *iterator(endpoint, filter) {
      assert.equal(endpoint, 'list')
      yield { data: [{ ...issue, pull_request: {} }] }
      yield { data: filter.assignee ? env.owned ?? [] : [issue] }
    } },
    graphql(query, variables) {
      if (query.includes('closingIssuesReferences')) {
        return { repository: { pullRequest: { state: 'OPEN', closingIssuesReferences: {
          nodes: [{ number: 23, repository: { nameWithOwner: repository.full_name } }], pageInfo: {},
        } } } }
      }
      assert.equal(variables.number, issue.number)
      if (++reads === 2) env.race?.()
      const nodes = structuredClone(history)
      const split = env.split && !variables.before
      return { repository: { issue: {
        state: issue.state.toUpperCase(), number: issue.number,
        assignees: { totalCount: issue.assignees.length, nodes: structuredClone(issue.assignees) },
        timelineItems: { nodes: split ? nodes.slice(-1) : variables.before ? nodes.slice(0, -1) : nodes,
          pageInfo: { hasPreviousPage: split, startCursor: 'previous' } },
        closedByPullRequestsReferences: { nodes: links, pageInfo: { hasNextPage: env.overflow } },
      } } }
    },
  }
  const execute = (event, fields, offset = 1000) => run(event, { ...payload, ...fields }, github,
    { now: start + offset, log: () => {} })
  const command = (body, who = user, offset = 1000) =>
    execute('issue_comment', { comment: comment(body, who, offset) }, offset)
  const sweep = (offset = lifetime, dry = false) => execute(dry ? 'workflow_dispatch' : 'schedule', {}, offset)
  const env = { claimed, command, sweep, issue, history, writes, links, execute, comment, github, repository }
  return env
}

test('standalone human commands only, no edits, closed issues or pull requests', async () => {
  const f = fixture()
  for (const body of ['/claim @someone', '/claim\nmore', '/claimant', 'Please /claim', '/unclaim all']) {
    await f.command(body)
  }
  await f.command('/claim', { ...user, type: 'Bot' })
  await f.execute('issue_comment', { action: 'edited', comment: f.comment('/claim') })
  f.issue.pull_request = {}
  await f.command('/claim')
  delete f.issue.pull_request
  f.issue.state = 'closed'
  await f.command('/claim')
  assert.deepEqual(f.writes, [])
})

test('Stage records a real assignment, never scaffolds, and only its owner can release it', async () => {
  const f = fixture()
  assert.deepEqual(await f.command('/claim', user, -1000), {})
  assert.deepEqual(f.writes, ['assign', 'comment'])
  await f.command('/claim')
  f.permission = { permission: 'admin' }
  await f.command('/unclaim', other)
  assert.deepEqual(f.issue.assignees, [user])
  await f.command('/unclaim')
  assert.deepEqual(f.issue.assignees, [])
  assert.equal(f.writes.filter(w => w === 'assign').length, 1)
})

test('legacy Stage #23 sequence releases only the recorded claimant', async () => {
  const f = fixture()
  f.history.push(assignment(user, other, -30000), { __typename: 'UnassignedEvent', assignee: user })
  f.claimed()
  f.issue.assignees.push(other)
  f.history.push(assignment(other, other, 1000))
  await f.command('/unclaim', user, 20000)
  assert.deepEqual(f.issue.assignees, [other])
})

test('48 hours from acceptance, no reset by claim retries, dry run is read-only', async () => {
  const f = fixture()
  f.claimed()
  await f.command('/claim', user, 10000)
  assert.deepEqual((await f.sweep(lifetime - 1)).released, [])
  assert.deepEqual((await f.sweep(lifetime, true)).released, [23])
  assert.deepEqual(f.writes, [])
  assert.deepEqual((await f.sweep()).released, [23])
  assert.deepEqual((await f.sweep()).released, [])
  assert.deepEqual(f.writes, ['release'])
})

test('manual assignments, unrelated bots, edited history, closed and reopened issues are preserved', async () => {
  for (const change of [
    f => { f.history[1].actor = user },
    f => { f.history[1].actor = { ...bot, login: 'other' } },
    f => { f.history[0].lastEditedAt = at(500) },
    f => { f.history.shift() },
    f => { f.issue.state = 'closed' },
    f => { f.history.push({ __typename: 'ClosedEvent' }, { __typename: 'ReopenedEvent' }) },
  ]) {
    const f = fixture()
    f.claimed()
    change(f)
    await f.sweep()
    assert.deepEqual(f.writes, [])
  }
})

test('the sweep rechecks a reclaim by the same user, manual takeover, closure and new linked work', async () => {
  for (const change of [
    f => { f.comment('/claim', user, lifetime - 10); f.history.push(assignment(user, bot, lifetime - 1)) },
    f => f.history.push(assignment(user, other, lifetime - 1)),
    f => { f.issue.state = 'closed' },
    f => f.links.push({ state: 'OPEN', author: user }),
  ]) {
    const f = fixture()
    f.claimed()
    f.race = () => change(f)
    await f.sweep()
    assert.deepEqual(f.writes, [])
  }
})

test('only the untouched one-commit scaffold is exempt from open PR protection', async () => {
  const f = fixture('windrust')
  f.claimed()
  const scaffold = { state: 'OPEN', isDraft: true, author: bot, headRefName: 'issue-23',
    changedFiles: 0, commits: { totalCount: 1, nodes: [{ commit: { messageHeadline: 'chore: start work on #23' } }] } }
  for (const change of [{ author: user }, { changedFiles: 1 }, { isDraft: false }, { commits: { totalCount: 2 } }]) {
    f.links[0] = { ...scaffold, ...change }
    await f.sweep()
  }
  assert.deepEqual(f.writes, [])
  f.links[0] = scaffold
  await f.sweep()
  assert.deepEqual(f.writes, ['release'])
  assert.deepEqual(f.issue.labels, ['unclaimed'])
})

test('an expired claim does not remove another assignee or its claimed label', async () => {
  const f = fixture('remake-ui')
  f.claimed()
  f.issue.assignees.push(other)
  f.history.push(assignment(other, other, 1000))
  await f.sweep()
  assert.deepEqual(f.issue.assignees, [other])
  assert.deepEqual(f.issue.labels, ['claimed'])
})

test('managed permissions never authorize blanket removal', async () => {
  for (const permission of [{ permission: 'write' }, { role_name: 'triage' }, { permission: 'read' }]) {
    const f = fixture('windrust')
    f.permission = permission
    f.claimed()
    f.issue.assignees.push(other)
    await f.command('/unclaim', other)
    assert.deepEqual(f.issue.assignees, permission.permission === 'read' ? [user, other] : [other])
  }
})

test('ineligible managed users reserve once and can release the reservation', async () => {
  const f = fixture('remakelive-studio')
  f.ineligible = true
  assert.deepEqual(await f.command('/claim', user, -1000), { scaffoldIssue: 23 })
  await f.command('/claim')
  assert.deepEqual(f.writes, ['assign', 'comment', 'assign'])
  await f.command('/unclaim')
  assert.equal(f.writes.at(-1), 'delete')
  assert.deepEqual(f.issue.labels, ['unclaimed'])
})

test('an assignment retry retains the original reservation clock', async () => {
  const f = fixture('nnnoiseless')
  f.ineligible = true
  await f.command('/claim', user, -1000)
  f.ineligible = false
  f.offset = 2000
  await f.command('/claim')
  await f.sweep()
  assert.deepEqual(f.writes.slice(-2), ['release', 'delete'])
})

test('legacy reservations, pagination, and forged markers', async () => {
  const f = fixture('vizepress')
  f.issue.labels = ['claimed']
  f.comment('<!-- vizepress-claim:12 -->', user)
  await f.sweep()
  assert.deepEqual(f.writes, [])
  f.comment('<!-- vizepress-claim:12 -->', bot, 0)
  await f.sweep()
  assert.deepEqual(f.writes, ['delete'])
  const g = fixture()
  g.claimed()
  g.split = true
  const state = await readState(g.github, {}, 23, null)
  assert.equal(state.records.length, 1)
})

test('managed quotas and same-repository PR auto-claims', async () => {
  const f = fixture('windrust')
  f.owned = Array.from({ length: 5 }, (_, number) => ({ number }))
  await f.command('/claim', user, -2000)
  assert.deepEqual(f.writes, ['comment'])
  const g = fixture('windrust')
  const pull = { number: 88, user, base: { ref: 'main' }, head: { repo: { full_name: 'fork/windrust' } } }
  await g.execute('pull_request', { action: 'opened', pull_request: pull })
  assert.deepEqual(g.writes, [])
  pull.head.repo.full_name = g.repository.full_name
  await g.execute('pull_request', { action: 'opened', pull_request: pull })
  assert.deepEqual(g.writes, ['assign', 'comment'])
  await g.sweep()
  assert.deepEqual(g.writes, ['assign', 'comment', 'release'])
})

test('competing claim and silently skipped Stage assignment', async () => {
  const f = fixture()
  f.race = () => { f.issue.assignees = [other] }
  await f.command('/claim')
  assert.deepEqual(f.writes, [])
  const g = fixture()
  g.ineligible = true
  await assert.rejects(g.command('/claim'), /did not assign/)
  assert.deepEqual(g.writes, ['assign'])
})

test('a queued unclaim never releases a newer assignment, even to the same person', async () => {
  const f = fixture()
  f.claimed()
  const comment = f.comment('/unclaim', user, 100)
  f.history.push({ __typename: 'UnassignedEvent', id: 'released', assignee: user, createdAt: at(200) })
  f.comment('/claim', user, 300)
  f.history.push(assignment(user, bot, 400))
  await f.execute('issue_comment', { comment })
  assert.deepEqual(f.writes, [])
  await f.sweep(lifetime + 400)
  assert.deepEqual(f.writes, ['release'])
})
