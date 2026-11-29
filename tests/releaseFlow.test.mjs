import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('every release deploys Pages after the shared release flow, so the footer version is live', () => {
 const lines = read('scripts/release.sh').split('\n')
 const shared = lines.findIndex((l) => l.includes('.claude/scripts/release.sh'))
 const deploy = lines.findIndex((l) => l.includes('deploy-pages.sh'))
 assert.ok(shared >= 0 && deploy > shared, 'deploy-pages.sh must run after the shared release script')
})

test('make deploy and the release flow share one verified deploy script', () => {
 assert.match(read('Makefile'), /^deploy:.*\n\tscripts\/deploy-pages\.sh/m)
 const script = read('scripts/deploy-pages.sh')
 assert.match(script, /gh workflow run ci\.yml --ref main -f deploy_pages=true/)
 assert.match(script, /gh run watch .*--exit-status/)
 assert.match(script, /package\.json/, 'compares the live bundle against the package.json version')
})

test('release syncs the exact released commit only after verified Pages deployment', () => {
 const lines = read('scripts/release.sh').split('\n')
 const deploy = lines.findIndex(l => l.includes('/deploy-pages.sh'))
 const sync = lines.findIndex(l => l.includes('/sync-develop.sh'))
 assert.ok(deploy >= 0 && sync > deploy)
 assert.match(lines[sync], /released_sha/)
 assert.match(read('scripts/deploy-pages.sh'), /--commit "\$sha"/)
})
