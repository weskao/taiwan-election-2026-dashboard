import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8')

test('a failed push run sends a Telegram alert for every push job', () => {
  const job = ci.split('\n  notify-telegram:\n')[1]
  assert.ok(job, 'notify-telegram job is missing')
  assert.match(job, /needs: \[verify, performance-compare\]/)
  assert.match(job, /if: \$\{\{ failure\(\) && github\.event_name == 'push' \}\}/)
  assert.match(job, /secrets\.TELEGRAM_BOT_TOKEN/)
  assert.match(job, /secrets\.TELEGRAM_CHAT_ID/)
})
