#!/usr/bin/env bash
# Back-merge a verified release without switching the caller's branch or discarding develop changes.
set -euo pipefail
fail() { echo "sync-develop: $*" >&2; exit 1; }
[[ $# == 1 ]] || fail "usage: scripts/sync-develop.sh RELEASE_SHA"
released=$(git rev-parse --verify "$1^{commit}")
git fetch -q origin refs/heads/main:refs/remotes/origin/main refs/heads/develop:refs/remotes/origin/develop
git merge-base --is-ancestor "$released" origin/main || fail "release commit is not on origin/main"
if git merge-base --is-ancestor "$released" origin/develop; then
  echo "sync-develop: develop already contains $released"
  exit 0
fi
temp=$(mktemp -d)
worktree="$temp/merge"
cleanup() {
  git worktree remove --force "$worktree" >/dev/null 2>&1 || true
  rmdir "$temp" 2>/dev/null || true
}
trap cleanup EXIT
git worktree add --detach "$worktree" origin/develop
if ! git -C "$worktree" merge --no-edit "$released"; then
  echo "sync-develop: merge conflicts; remote develop was not changed. Resolve these files explicitly:" >&2
  git -C "$worktree" diff --name-only --diff-filter=U >&2
  git -C "$worktree" merge --abort
  fail "after resolving conflicts on develop, rerun the sync for $released; do not repeat the release"
fi
git -C "$worktree" push origin HEAD:refs/heads/develop || fail "develop may have advanced; fetch and rerun sync for $released (never force-push)"
echo "sync-develop: merged $released into origin/develop"
