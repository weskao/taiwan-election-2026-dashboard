#!/usr/bin/env bash
set -euo pipefail
root="$(git rev-parse --show-toplevel)"
cd "$root"
base="$(git rev-parse "${1:?Supply the baseline commit}^{commit}")"
candidate="$(git rev-parse HEAD)"
git diff --quiet HEAD || { echo 'Commit tracked changes before profiling.' >&2; exit 1; }
mkdir -p "${2:-performance-results}"
out="$(cd "${2:-performance-results}" && pwd)"
scratch="$(mktemp -d)"
worktree="$scratch/base"
cleanup(){ git -C "$root" worktree remove --force "$worktree" 2>/dev/null || true; rm -rf "$scratch"; }
trap cleanup EXIT
git worktree add --detach "$worktree" "$base"
cp e2e/performance-profile.spec.ts "$worktree/e2e/"
cp scripts/profile-summary.mjs "$worktree/scripts/"
cp playwright.config.ts "$worktree/playwright.config.ts"
cp public/data/cec.json "$worktree/public/data/cec.json"
cp public/maps/tw-counties.geojson "$worktree/public/maps/tw-counties.geojson"
{
 echo "baseline=$base"
 echo "candidate=$candidate"
 echo "live_refresh=${PROFILE_LIVE_REFRESH:-0}"
 node --version
 uname -a
 node --input-type=module -e "import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';for(const f of ['public/data/cec.json','public/maps/tw-counties.geojson'])console.log(f,createHash('sha256').update(readFileSync(f)).digest('hex'))"
} > "$out/environment.txt"
npm ci
if [[ "${PROFILE_INSTALL_DEPS:-0}" == 1 ]]; then npx playwright install --with-deps chromium webkit; else npx playwright install chromium webkit; fi
(cd "$worktree" && npm ci)
candidate_pw="$(node -p "require('./node_modules/@playwright/test/package.json').version")"
baseline_pw="$(cd "$worktree" && node -p "require('./node_modules/@playwright/test/package.json').version")"
[[ "$candidate_pw" == "$baseline_pw" ]] || { echo 'Playwright version differs; comparison would not be fair.' >&2; exit 1; }
echo "playwright=$candidate_pw" >> "$out/environment.txt"
run_profile(){
 local dir="$1" label="$2"
 (cd "$dir" && npm run build && PROFILE_BASELINE="$([[ "$label" == baseline ]] && echo 1 || echo 0)" npx playwright test e2e/performance-profile.spec.ts --project=desktop --project=Android --project='iPhone WebKit' --workers=1 --repeat-each=3 --reporter=line) 2>&1 | tee "$out/$label.log"
}
run_profile "$worktree" baseline
run_profile "$root" candidate
node scripts/profile-summary.mjs "$out/baseline.log" "$out/candidate.log" "$out/summary.json"
