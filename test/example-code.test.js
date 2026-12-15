import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {runInNewContext} from 'node:vm'

test('both localized Playground Python samples can run as copied', t => {
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8')
  const start = app.indexOf('function examples(){')
  const end = app.indexOf('const talkLabel', start)
  assert.ok(start >= 0 && end > start)
  for (const locale of [0, 1]) {
    const sample = runInNewContext(app.slice(start, end) + '\nexamples()[2][2]', {
      t: (zh, en) => locale === 0 ? zh : en
    })
    assert.match(sample.trimEnd().split('\n').at(-1), /^# \S/)
    const result = spawnSync('python3', ['-'], {input: sample, encoding: 'utf8'})
    if (result.error?.code === 'ENOENT') {
      t.diagnostic('python3 unavailable; checked sample structure only')
      continue
    }
    assert.ifError(result.error)
    assert.equal(result.status, 0, result.stderr)
    assert.equal(result.stdout.trim(), '[3, 1, 2]')
  }
})
