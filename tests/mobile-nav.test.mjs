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

test('leaving the mobile layout closes the disclosure without moving desktop focus', () => {
  const start = app.indexOf("  const menu = $('#menu');");
  const end = app.indexOf("  // Keep the opener", start);
  assert.ok(start >= 0 && end > start);
  const calls = [];
  const listeners = {};
  const attributes = new Map();
  const classes = new Set();
  const navLink = {focus() { calls.push('focus link'); }};
  const nav = {
    classList: {
      contains: name => classes.has(name),
      toggle(name, enabled) { enabled ? classes.add(name) : classes.delete(name); }
    },
    querySelector: () => navLink
  };
  const menu = {
    setAttribute(name, value) { attributes.set(name, value); },
    querySelector: () => ({setAttribute() {}}),
    addEventListener(event, handler) { listeners[event] = handler; }
  };
  runInNewContext(app.slice(start, end), {
    $: selector => selector === '#menu' ? menu : nav,
    window: {matchMedia(query) {
      assert.equal(query, '(max-width: 930px)');
      return {addEventListener(event, handler) { listeners['media:' + event] = handler; }};
    }},
    document: {addEventListener() {}}
  });
  listeners.click();
  assert.equal(attributes.get('aria-expanded'), 'true');
  assert.deepEqual(calls, ['focus link']);
  listeners['media:change']?.({matches: false});
  assert.equal(attributes.get('aria-expanded'), 'false', 'desktop transition must reset disclosure');
  assert.equal(classes.has('open'), false);
  assert.deepEqual(calls, ['focus link'], 'desktop navigation focus remains in place');
  listeners['media:change']?.({matches: true});
  assert.equal(classes.has('open'), false, 'returning to mobile must not reopen the menu');
});
