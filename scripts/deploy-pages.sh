#!/usr/bin/env bash
# Deploy remote main to GitHub Pages through CI, wait for it, then confirm the live bundle carries the
# package.json version (the footer reads it). Run by scripts/release.sh and `make deploy`.
set -euo pipefail
cd "$(dirname "$0")/.."

fail() { echo "deploy-pages: $*" >&2; exit 1; }

git fetch -q origin main
sha=$(git rev-parse HEAD)
[[ $# == 0 || $1 == "$sha" ]] || fail "local HEAD is not the requested release commit"
[[ $sha == $(git rev-parse origin/main) ]] || fail "local HEAD differs from origin/main; refusing to deploy a different commit"
version=$(node -p "require('./package.json').version")
latest() { gh run list --workflow ci.yml --event workflow_dispatch --branch main --commit "$sha" --limit 1 --json databaseId --jq '.[0].databaseId // 0'; }

before=$(latest)
gh workflow run ci.yml --ref main -f deploy_pages=true
for _ in $(seq 30); do
  id=$(latest)
  [[ $id != "$before" ]] && break
  sleep 2
done
[[ $id != "$before" ]] || fail "dispatched run did not appear"
url=$(gh run view "$id" --json url --jq .url)
echo "deploy-pages: watching $url"
gh run watch "$id" --exit-status >/dev/null || fail "CI/deploy failed: $url"
[[ $(gh run view "$id" --json headSha --jq .headSha) == "$sha" ]] || fail "CI did not deploy the requested commit"

site=$(gh api "repos/{owner}/{repo}/pages" --jq .html_url)
# The minifier may quote the version with " ' or a backtick. A fresh query string bypasses the Pages CDN cache; retry while the new deploy propagates.
for _ in $(seq 20); do
  # A transient HTML or asset failure must not abort the CDN propagation check.
  if ! index=$(curl -fsS "$site?v=$RANDOM") ||
     ! bundle=$(for js in $(grep -oE 'assets/[^"]+\.js' <<<"$index" | sort -u); do curl -fsS "$site$js" || exit 1; done); then
    sleep 15
    continue
  fi
  # Search only after collecting the full bundle, avoiding SIGPIPE on a match.
  if grep -qE "[\"'\`]${version//./\\.}[\"'\`]" <<<"$bundle"; then
    echo "deploy-pages: live site serves v$version ($site)"
    exit 0
  fi
  sleep 15
done
fail "live bundle at $site does not contain version $version: $url"
