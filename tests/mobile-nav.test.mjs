import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const app = await readFile(new URL('../public/products/app.js', import.meta.url), 'utf8');

test('mobile navigation moves focus to the destination without changing desktop or modified clicks', () => {
  const start = app.indexOf("document.addEventListener('click', e => {\n    const node =");
  const end = app.indexOf('function search()', start);
  assert.ok(start >= 0 && end > start);
  let click;
  let mobile = true;
  const calls = [];
  runInNewContext(app.slice(start, end), {
    document: {addEventListener(event, handler) {
      assert.equal(event, 'click');
      click = handler;
    }},
    nav: {contains: node => node.inMainNav},
    menu: {getClientRects: () => mobile ? [{}] : []},
    navigate: hash => calls.push(['navigate', hash]),
    $: selector => ({focus(options) {
      assert.equal(options.preventScroll, true);
      calls.push(['focus', selector]);
    }})
  });
  function activate(hash, options = {}) {
    const node = {
      hash, inMainNav: true, dataset: {},
      hasAttribute: () => false,
      getAttribute: name => name === 'href' ? hash : null
    };
    click({target: {closest: () => node}, preventDefault() { calls.push(['preventDefault']); }, ...options});
    return calls.splice(0);
  }
  for (const hash of ['#products', '#home', '#scenes', '#about']) {
    assert.deepEqual(activate(hash), [['preventDefault'], ['navigate', hash], ['focus', hash + ' :is(h1, h2)']]);
  }
  assert.deepEqual(activate('../#docs'), []);
  assert.deepEqual(activate('../'), []);
  assert.deepEqual(activate('#scenes', {ctrlKey: true}), []);
  mobile = false;
  assert.deepEqual(activate('#scenes'), [['preventDefault'], ['navigate', '#scenes']]);
});
