#!/usr/bin/env bash
# Run from a trusted checkout; all issue text is passed via environment/arguments.
set -euo pipefail
[[ "${ISSUE_NUMBER}" =~ ^[1-9][0-9]*$ ]] || { echo "Invalid issue number" >&2; exit 1; }
git check-ref-format "refs/heads/${BASE_BRANCH}"
BRANCH="issue-${ISSUE_NUMBER}"
# Check existing PRs before ever touching a branch, including closed PRs.
prs="$(gh pr list --repo "$GITHUB_REPOSITORY" --head "$BRANCH" --state all --limit 100 --json number,headRepositoryOwner,isCrossRepository --jq '[.[] | select(.isCrossRepository == false)] | length')"
if [[ "$prs" != 0 ]]; then echo "A PR already exists for $BRANCH; skipping."; exit 0; fi
# ls-remote code 2 is an absent ref. Do not treat authentication/network failures as absence.
if git ls-remote --exit-code --heads origin "refs/heads/$BRANCH" >/dev/null; then
  git fetch origin "+refs/heads/$BRANCH:refs/remotes/origin/$BRANCH"
  if [[ "$(git rev-list --count "origin/$BASE_BRANCH..origin/$BRANCH")" == 0 ]]; then
    echo "Existing branch has no new commits; leaving it untouched."
    exit 0
  fi
else
  status=$?
  [[ "$status" == 2 ]] || exit "$status"
  git checkout -b "$BRANCH" "origin/$BASE_BRANCH"
  git commit --allow-empty -m "chore: start work on #$ISSUE_NUMBER"
  git push -u origin "$BRANCH"
fi
# A concurrent human may have opened a PR during branch creation. Only classify
# GitHub's exact policy rejection as an expected fallback; don't swallow other errors.
body="$(printf 'Closes #%s\n\nDraft PR created automatically when the issue was claimed.\n\n- Branch: `%s`' "$ISSUE_NUMBER" "$BRANCH")"
if result="$(gh pr create --repo "$GITHUB_REPOSITORY" --draft --base "$BASE_BRANCH" --head "$BRANCH" --title "Draft: #$ISSUE_NUMBER - $ISSUE_TITLE" --body "$body" 2>&1)"; then
  printf '%s\n' "$result"
  exit 0
fi
printf '%s\n' "$result" >&2
prs="$(gh pr list --repo "$GITHUB_REPOSITORY" --head "$BRANCH" --state all --limit 100 --json number,headRepositoryOwner,isCrossRepository --jq '[.[] | select(.isCrossRepository == false)] | length')"
if [[ "$prs" != 0 ]]; then echo "A PR already exists; skipping."; exit 0; fi
if [[ "$result" == *"GitHub Actions is not permitted to create or approve pull requests (createPullRequest)"* ]]; then
  # Base refs are repository metadata; encode the ref for a safe URL.
  url="$(node -e 'const [server,repo,base,head]=process.argv.slice(1); console.log(server+"/"+repo+"/compare/"+encodeURIComponent(base)+"..."+encodeURIComponent(head)+"?expand=1")' "${GITHUB_SERVER_URL:-https://github.com}" "$GITHUB_REPOSITORY" "$BASE_BRANCH" "$BRANCH")"
  echo "::warning::Repository policy blocks Actions-created PRs. The branch is ready; open the draft manually."
  printf '### Draft PR requires a human\n\nThe issue remains claimed and the branch is ready. [Open a pull request](%s) and select **Create draft pull request**.\n\n`Closes #%s`\n' "$url" "$ISSUE_NUMBER" >> "${GITHUB_STEP_SUMMARY:?}"
  exit 0
fi
exit 1
