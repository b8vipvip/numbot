import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const source = await readFile(new URL('../public/products/app.js', import.meta.url), 'utf8');
function makeCopyFixture() {
  const start = source.indexOf('async function copyLink(');
  const end = source.indexOf('function favoriteButton(', start);
  assert.ok(start !== -1 && end > start);
  const pageStart = source.indexOf('function showPage()');
  const pageEnd = source.indexOf('function navigate(', pageStart);
  assert.ok(pageStart >= 0 && pageEnd > pageStart);
  const shown = [], messages = [], writes = [];
  const modal = {
    open: false,
    showModal() { this.open = true; shown.push(input.value); },
    close() { this.open = false; },
  };
  const location = {href:'https://example.test/numbot/#products?q=old', get hash() { return new URL(this.href).hash; }};
  const input = {value:'', select() {}};
  const {copy, showPage} = runInNewContext(source.slice(start, end)
    + source.slice(pageStart, pageEnd) + '\n({copy: copyLink, showPage})', {
    URL, location, latestCopyRequest:0,
    history:{state:{y:0, opener:'fixture'}}, dialog:{open:false}, window:{scrollTo() {}}, document:{},
    parseOverlay() { return null; }, toggleMenu() {}, readFilters() {}, renderCatalog() {}, returnFocus() {},
    navigator:{clipboard:{writeText(url) {
      return new Promise((resolve, reject) => writes.push({url, resolve, reject}));
    }}},
    $(selector) { return selector === '#copy-text' ? input : modal; },
    notify(message) { messages.push(message); }
  });
  return {location, copy, shown, messages, writes, modal, showPage};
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


test('navigation closes an already-open fallback and a new copy can open it again', async () => {
  const {location, copy, writes, modal, shown, showPage} = makeCopyFixture();
  const pending = copy('#products?q=old');
  writes[0].reject(new Error('permission denied'));
  await pending;
  assert.equal(modal.open, true);

  location.href = 'https://example.test/numbot/#products?q=new';
  showPage();
  assert.equal(modal.open, false);

  const retry = copy('#products?q=new');
  writes[1].reject(new Error('permission denied'));
  await retry;
  assert.equal(modal.open, true);
  assert.equal(shown.at(-1), 'https://example.test/numbot/#products?q=new');
});

test('returning to the original URL does not revive a copy from a previous view', async () => {
  const {location, copy, writes, modal, showPage} = makeCopyFixture();
  const original = location.href;
  const pending = copy('#products?q=old');
  location.href = 'https://example.test/numbot/#products?q=new';
  showPage();
  location.href = original;
  showPage();

  writes[0].reject(new Error('permission denied'));
  await pending;
  assert.equal(modal.open, false);
});
