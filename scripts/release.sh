#!/usr/bin/env bash
# `/release` and `make release` run this instead of the shared script: the gate first, then the shared
# release flow unchanged (package.json bump, CHANGELOG.md, tag, push, GitHub Release), then deploy Pages so the
# live footer shows the released version.
set -euo pipefail
"$(dirname "$0")/release-gate.sh" "$@"
"$HOME/.claude/scripts/release.sh" "$@"
"$(dirname "$0")/deploy-pages.sh"
