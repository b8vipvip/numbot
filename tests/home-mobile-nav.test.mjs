import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

test('homepage discards the expanded navigation state when leaving mobile layout', async () => {
  const css = await readFile(new URL('../public/style.css', import.meta.url), 'utf8');
  const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  const start = app.indexOf('function menu(id,open)');
  const stop = app.indexOf("document.addEventListener('click'", start);
  assert.ok(start >= 0 && stop > start);
  let onViewportChange;
  let menuExpanded = 'true';
  let navOpen = true;
  const language = {hidden: false};
  const menu = {setAttribute(name, value) {
    assert.equal(name, 'aria-expanded');
    menuExpanded = value;
  }};
  const nav = {classList:{toggle(name, value) {
    assert.equal(name, 'open');
    navOpen = value;
  }}};
  runInNewContext(app.slice(start, stop), {
    $: selector => ({'#menu': menu, '#nav': nav, '#languages': language})[selector],
    matchMedia(query) {
      assert.match(css, new RegExp('@media\\s*\\(' + query.slice(1,-1).replace(/ /g, '\\s*') + '\\)'));
      return {addEventListener(event, handler) {
        assert.equal(event, 'change');
        onViewportChange = handler;
      }};
    }
  });
  assert.equal(typeof onViewportChange, 'function');
  onViewportChange({matches:true});
  assert.equal(navOpen, true);
  onViewportChange({matches:false});
  assert.equal(navOpen, false);
  assert.equal(menuExpanded, 'false');
  onViewportChange({matches:true});
  assert.equal(navOpen, false);
  assert.equal(language.hidden, false);
});
