import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
const start = app.indexOf('let connection = 0');
const end = app.indexOf('function dashboard()', start);
assert.ok(start >= 0 && end > start);

test('usage refresh updates the counters without replacing focused console controls', async () => {
  const panel = {};
  const usage = {innerHTML: ''};
  let rendered = 0;
  const model = runInNewContext(`
    let key = '', summary;
    ${app.slice(start, end)}
    ({connect, currentKey: () => key})
  `, {
    $: id => ({'#usage': usage, '#account': panel}[id]),
    fetch: async () => ({ok: true, json: async () => ({id: 'fixture', calls: rendered + 2})}),
    definition: rows => JSON.stringify(rows),
    escapeHTML: String,
    t: (zh, en) => en,
    dashboard: () => rendered++,
  });
  await model.connect('synthetic-key');
  assert.equal(model.currentKey(), 'synthetic-key');
  assert.equal(rendered, 1, 'initial connection renders the connected controls');
  await model.connect('synthetic-key');
  assert.equal(rendered, 1, 'refresh keeps the existing controls and their focus');
  assert.match(usage.innerHTML, /"Completed requests",3/);
});
