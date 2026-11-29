#!/usr/bin/env bash
# Deploy remote main to GitHub Pages through CI, wait for it, then confirm the live bundle carries the
# package.json version (the footer reads it). Run by scripts/release.sh and `make deploy`.
set -euo pipefail
cd "$(dirname "$0")/.."

fail() { echo "deploy-pages: $*" >&2; exit 1; }

version=$(node -p "require('./package.json').version")
latest() { gh run list --workflow ci.yml --event workflow_dispatch --branch main --limit 1 --json databaseId --jq '.[0].databaseId // 0'; }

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

site=$(gh api "repos/{owner}/{repo}/pages" --jq .html_url)
# The minifier may quote the version with " ' or a backtick. A fresh query string bypasses the Pages CDN cache; retry while the new deploy propagates.
for _ in $(seq 20); do
  index=$(curl -fsS "$site?v=$RANDOM")
  if for js in $(grep -oE 'assets/[^"]+\.js' <<<"$index" | sort -u); do curl -fsS "$site$js"; done | grep -qE "[\"'\`]${version//./\\.}[\"'\`]"; then
    echo "deploy-pages: live site serves v$version ($site)"
    exit 0
  fi
  sleep 15
done
fail "live bundle at $site does not contain version $version: $url"
