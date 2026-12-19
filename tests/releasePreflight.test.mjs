import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))

test('local verify audits the production output after building, before browsers', () => {
  const make = readFileSync(join(root, 'Makefile'), 'utf8')
  const verify = /^verify:.*\n((?:\t.*\n)+)/m.exec(make)?.[1] ?? ''
  assert.match(verify, /run build[^\n]*\n\t.*run verify:public-build\n\t.*e2e/)
})

test('Pages verification retries transient HTML and JavaScript fetch failures without redispatching', t => {
  const temp = mkdtempSync(join(tmpdir(), 'pages-verify-'))
  t.after(() => rmSync(temp, { recursive: true, force: true }))
  function mock(name, body) {
    writeFileSync(join(temp, name), '#!/bin/sh\nset -eu\n' + body, { mode: 0o755 })
  }
  mock('git', 'case "$1" in fetch) exit 0;; rev-parse) echo release-sha;; *) exit 99;; esac')
  mock('gh', [
    'case "$1 $2" in',
    '  "run list") if [ -f "$FAKE/dispatch" ]; then echo 2; else echo 1; fi;;',
    '  "workflow run") echo dispatch >> "$FAKE/dispatch";;',
    '  "run view") case "$5" in url) echo https://example.test/runs/2;; headSha) echo release-sha;; *) exit 99;; esac;;',
    '  "run watch") exit 0;;',
    '  "api repos/{owner}/{repo}/pages") echo https://example.test/site/;;',
    '  *) exit 99;;',
    'esac',
  ].join('\n'))
  mock('curl', [
    'case "$2" in',
    '  https://example.test/site/\\?v=*)',
    '    if [ ! -f "$FAKE/html-error" ]; then touch "$FAKE/html-error"; exit 22; fi',
    '    echo \'<script type="module" src="./assets/index.js"></script>\';;',
    '  https://example.test/site/assets/index.js)',
    '    if [ ! -f "$FAKE/js-error" ]; then touch "$FAKE/js-error"; exit 22; fi',
    String.raw`    printf '"%s"\n' "$VERSION";;`,
    '  *) exit 99;;',
    'esac',
  ].join('\n'))
  mock('sleep', 'exit 0')
  const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
  const result = spawnSync('bash', ['scripts/deploy-pages.sh', 'release-sha'], {
    cwd: root, encoding: 'utf8',
    env: { ...process.env, PATH: temp + delimiter + process.env.PATH, FAKE: temp, VERSION: version },
  })
  assert.equal(result.status, 0, result.stderr + result.stdout)
  assert.equal(readFileSync(join(temp, 'dispatch'), 'utf8'), 'dispatch\n')
  assert.match(result.stdout, /live site serves v/)
})
