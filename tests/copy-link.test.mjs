import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const source = await readFile(new URL('../public/products/app.js', import.meta.url), 'utf8');
function makeCopyFixture() {
  const start = source.indexOf('async function copyLink(');
  const end = source.indexOf('function favoriteButton(', start);
  assert.ok(start !== -1 && end > start);
  const shown = [], messages = [], writes = [];
  const location = {href:'https://example.test/numbot/#products?q=old'};
  const input = {value:'', select() {}};
  const copy = runInNewContext(source.slice(start, end) + '\ncopyLink', {
    URL, location, latestCopyRequest:0,
    navigator:{clipboard:{writeText(url) {
      return new Promise((resolve, reject) => writes.push({url, resolve, reject}));
    }}},
    $(selector) { return selector === '#copy-text' ? input : {showModal() { shown.push(input.value); }}; },
    notify(message) { messages.push(message); }
  });
  return {location, copy, shown, messages, writes};
}

test('a clipboard rejection after changing filters does not show an outdated link', async () => {
  const {location, copy, shown, writes} = makeCopyFixture();
  const pending = copy('#products?q=old');
  location.href = 'https://example.test/numbot/#products?q=new';
  writes[0].reject(new Error('permission denied'));
  await pending;
  assert.deepEqual(shown, []);
});

test('only the latest copy request reports feedback on the same page', async () => {
  const {copy, shown, messages, writes} = makeCopyFixture();
  const first = copy('#products?q=old');
  const second = copy('#products?q=new');
  writes[1].reject(new Error('permission denied'));
  await second;
  writes[0].resolve();
  await first;
  assert.deepEqual(shown, ['https://example.test/numbot/#products?q=new']);
  assert.deepEqual(messages, []);
});
