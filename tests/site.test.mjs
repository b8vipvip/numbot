import assert from 'node:assert/strict';
import {readFile, stat} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import '../public/products/catalog.js';

const read = file => readFile(new URL('../public/products/' + file, import.meta.url), 'utf8');
const catalog = globalThis.numbotCatalog;
const html = await read('index.html');
const app = await read('app.js');
const directory = await read('directory.js');

test('catalog entries have distinct repository names, categories and introductions', () => {
  assert.ok(catalog.length > 0);
  const names = new Set();
  for (const item of catalog) {
    assert.match(item.name, /^[A-Za-z0-9_.-]+$/);
    assert.ok(!names.has(item.name.toLowerCase()), item.name);
    names.add(item.name.toLowerCase());
    assert.ok(item.summary.trim() && item.group.trim());
    assert.ok(item.audience.trim() && item.format.trim());
    assert.ok(directory.includes("'" + item.group + "'"), item.name);
    assert.ok(item.fork === undefined || item.fork === true);
    assert.deepEqual(Object.keys(item).filter(k => !['name', 'group', 'summary', 'fork', 'kind', 'features', 'audience', 'format'].includes(k)), []);
  }
});

test('all featured products and scenario recommendations exist', () => {
  const lists = Array.from(app.matchAll(/(?:const featured = |tools: )\[([^\]]+)\]/g));
  assert.equal(lists.length, 4);
  for (const [,list] of lists) {
    for (const [,name] of list.matchAll(/'([^']+)'/g)) {
      assert.ok(catalog.some(item => item.name === name), name);
    }
  }
});

test('local links, icons and selectors have matching targets', () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [,id] of (html + app).matchAll(/(?:href="#|\$\('#)([\w-]+)/g)) {
    assert.ok(ids.includes(id), id);
  }
});

test('all referenced site assets are available locally', async () => {
  const css = await read('style.css');
  const refs = [...(html + css).matchAll(/(?:href="|src="|url\(")\.\/([^"]+)"/g)];
  assert.ok(refs.length >= 6);
  for (const [,file] of refs) {
    assert.ok((await stat(new URL('../public/products/' + file, import.meta.url))).size > 0, file);
  }
  assert.doesNotMatch(html, /<(?:script|img)\b[^>]*src="https?:/i);
  for (const link of html.matchAll(/<a [^>]*target="_blank"[^>]*>/g)) {
    assert.ok(link[0].includes('noopener'), link[0]);
  }
});

test('clearing comparisons moves focus out of the hidden tray', () => {
  const start = app.indexOf("$('#clear-compare').addEventListener");
  const end = app.indexOf("$('#selection').addEventListener", start);
  assert.ok(start >= 0 && end > start);
  const context = {
    selected: ['first', 'second'],
    trayHidden: false,
    focused: 'clear-compare',
    $(selector) {
      assert.equal(selector, '#clear-compare');
      return {addEventListener(type, callback) {
        assert.equal(type, 'click');
        context.activate = callback;
      }};
    },
    syncTray() { context.trayHidden = context.selected.length === 0; },
    query: {focus() {
      assert.equal(context.trayHidden, true);
      context.focused = 'query';
    }}
  };
  runInNewContext(app.slice(start, end), context);
  context.activate();
  assert.equal(context.selected.length, 0);
  assert.equal(context.trayHidden, true);
  assert.equal(context.focused, 'query');
});
