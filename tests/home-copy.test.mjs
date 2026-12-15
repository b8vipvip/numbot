import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const source = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
function fixture() {
  const start = source.indexOf('async function copyText(');
  const end = source.indexOf('const copyButton', start);
  assert.ok(start !== -1 && end > start);
  const location = {hash:'#home'};
  const input = {textContent:'first example', isConnected:true};
  const writes = [], messages = [], selections = [];
  const copy = runInNewContext(source.slice(start, end) + '\ncopyText', {
    location, latestCopyRequest:0,
    navigator:{clipboard:{writeText(text) {
      return new Promise((resolve, reject) => writes.push({text, resolve, reject}));
    }}},
    document:{createRange() {
      return {selectNodeContents(node) { this.value = node.textContent; }};
    }},
    window:{getSelection() {
      return {removeAllRanges() {}, addRange(range) { selections.push(range.value); }};
    }},
    t(zh,en) { return en; },
    notify(message) { messages.push(message); },
  });
  return {copy, input, location, writes, messages, selections};
}

test('a delayed failed copy does not select text from a route the user has left', async () => {
  const {copy, input, location, writes, messages, selections} = fixture();
  const pending = copy(input);
  location.hash = '#docs'; // Original homepage is hidden but still connected.
  writes[0].reject(new Error('Clipboard denied'));
  await pending;
  assert.deepEqual(selections, []);
  assert.deepEqual(messages, []);
});

test('changed text while copying does not turn a failed copy into a selection of different text', async () => {
  const {copy, input, writes, messages, selections} = fixture();
  const pending = copy(input);
  input.textContent = 'different example';
  writes[0].reject(new Error('Clipboard denied'));
  await pending;
  assert.equal(writes[0].text, 'first example');
  assert.deepEqual(selections, []);
  assert.deepEqual(messages, []);
});

test('only the latest copy updates feedback; manual selection still works on the current view', async () => {
  const {copy, input, writes, messages, selections} = fixture();
  const first = copy(input);
  const second = copy(input);
  writes[1].reject(new Error('Clipboard denied'));
  await second;
  writes[0].resolve();
  await first;
  assert.deepEqual(selections, ['first example']);
  assert.deepEqual(messages, ['Text selected. Copy it manually.']);
  const third = copy(input);
  writes[2].resolve();
  await third;
  assert.equal(messages.at(-1), 'Copied');
});
