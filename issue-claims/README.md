# Issue claims

Post a new comment containing only `/claim` on an open, unassigned issue.
Check Assignees or the reservation confirmation before starting. Post
`/unclaim` on that issue to release your own claim immediately, even
with a linked PR. Neither command changes manual assignments.

## When a claim expires

* A claim becomes eligible exactly 48 hours after GitHub records the
  Actions assignment (UTC), or the original bot reservation when GitHub
  cannot assign the user. Retries, edits, comments and labels do not renew
  it. A new accepted claim after release gets a new clock.
* The first successful scheduled sweep at or after the deadline releases
  the claimant. Callers schedule every 15 minutes. GitHub may delay or
  skip runs. Manual workflow dispatch on the default branch only prints
  the candidates and acceptance timestamps.
* An open PR linked for closure in GitHub protects the issue, including a
  draft. A mention alone does not count. The sole exception is an untouched
  GitHub Actions draft on `issue-N` with zero changed files and only the
  scaffold's start commit. Closing or unlinking work resumes eligibility
  at the original deadline. The action never closes PRs or deletes branches.
* Closed issues are skipped. Reopening does not revive a previous deadline.
  Release the old claim explicitly and claim again to start a new one.

## Profiles and trust

Stage Engine uses assignments only. WindRust, VizePress, nnnoiseless,
remake-ui and remakelive-studio also sync claimed/unclaimed labels, limit
contributors to five open claims per repository, support bot reservations
and allow triage/write/maintain/admin to release a single recorded claim.
Those callers retain automatic claims for same-repository PRs opened or
edited against the default branch with closing references. They pass a
numeric output to their separate scaffold job for explicit claims and
assignments. Fork PR events cannot start an automatic claim.

Only new standalone human commands are processed. The action rechecks the
current comment ID, author and body in the timeline, ignores edited and
superseded commands and discards commands queued for more than an hour.
Assignment provenance requires the latest assignment for that user to
come from GitHub Actions and a bot receipt naming that event ID, or
a matching unedited claim command in the hour before assignment with no
intervening assignment or issue lifecycle transition. This supports older
claims without adopting arbitrary assignments. Legacy automatic assignments
without evidence stay manual. Existing reservation markers must also be
unedited and authored by GitHub Actions.

The scheduler skips ambiguous or incomplete assignment sets. Jobs share a
repository queue and re-read eligibility and event identity before removing
one specific user. GitHub does not offer an atomic conditional removal,
so a manual reassignment between the final read and write can still race.
A failed API read stops processing rather than guessing.

## Integration

Pin this composite action by full commit SHA. Grant the claim job
`issues: write`, `pull-requests: read` and `contents: read`. Do not check
out contributor code in that job. Use the default branch for dispatch and
schedule. Only schedule performs automatic removals. Test with
`node --test tests/issue-claims.test.mjs` in this repository. The fixtures
call the same event handler with an in-memory API and clock.
