#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/bin"
export LOG="$tmp/log" GITHUB_STEP_SUMMARY="$tmp/summary"
export ISSUE_NUMBER=541 ISSUE_TITLE='test $(echo dangerous)' BASE_BRANCH='remake' GITHUB_REPOSITORY=RemakeLive/remakelive-studio
cat > "$tmp/bin/gh" <<'MOCK'
#!/usr/bin/env bash
printf 'gh %s\n' "$*" >> "$LOG"
if [[ "$1 $2" == "pr list" ]]; then
  if [[ "$SCENARIO" == existing ]]; then echo 1
  elif [[ "$SCENARIO" == race ]] && grep -q '^gh pr create' "$LOG"; then echo 1
  else echo 0; fi
  exit
fi
case "$SCENARIO" in
  policy|race) echo 'pull request create failed: GraphQL: GitHub Actions is not permitted to create or approve pull requests (createPullRequest)' >&2; exit 1;;
  other) echo 'GraphQL: invalid base ref' >&2; exit 1;;
  *) echo https://github.com/RemakeLive/remakelive-studio/pull/123;;
esac
MOCK
cat > "$tmp/bin/git" <<'MOCK'
#!/usr/bin/env bash
printf 'git %s\n' "$*" >> "$LOG"
case "$1" in
  ls-remote)
    case "$SCENARIO" in missing) exit 2;; network) exit 128;; esac;;
  rev-list) if [[ "$SCENARIO" == empty ]]; then echo 0; else echo 1; fi;;
esac
MOCK
chmod +x "$tmp/bin/"*
export PATH="$tmp/bin:$PATH"
run() { export SCENARIO="$1"; : > "$LOG"; : > "$GITHUB_STEP_SUMMARY"; bash "$ROOT/scripts/scaffold-issue.sh" >/dev/null 2>&1; }
run policy
grep -q 'Open a pull request' "$GITHUB_STEP_SUMMARY"
grep -q 'Closes #541' "$GITHUB_STEP_SUMMARY"
! grep -q '^git push' "$LOG"
run existing
! grep -q '^git ls-remote' "$LOG"
run race
! grep -q 'Open a pull request' "$GITHUB_STEP_SUMMARY"
run missing
grep -q '^git push' "$LOG"
grep -q '^gh pr create' "$LOG"
run empty
! grep -q '^gh pr create' "$LOG"
if run network; then echo "network error swallowed"; exit 1; fi
! grep -q '^git push' "$LOG"
if run other; then echo "unrelated error swallowed"; exit 1; fi
test ! -s "$GITHUB_STEP_SUMMARY"
echo '7 scaffold scenarios passed'
