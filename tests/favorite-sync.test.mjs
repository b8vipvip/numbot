import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const source = await readFile(new URL('../public/products/app.js', import.meta.url), 'utf8');

test('cross-tab favorite changes restore the focused saved card or the search field', () => {
  const start = source.indexOf("window.addEventListener('storage'");
  const end = source.indexOf('function card(', start);
  assert.ok(start >= 0 && end > start);
  for (const stillSaved of [true, false]) {
    const calls = [];
    let receive;
    const card = {dataset:{product:'sample'}, isConnected:true, closest:()=>true};
    runInNewContext(source.slice(start,end), {
      window:{addEventListener(_type, fn) { receive = fn; }},
      document:{activeElement:card}, filters:{saved:true}, savedKey:'test', favorites:new Set(),
      names:list=>list, renderCatalog(){ card.isConnected = false; },
      updateSaved(){},
      query:{focus(){ calls.push('search'); }},
      all:()=>stillSaved?[{dataset:{product:'sample'}, focus(){ calls.push('same-card'); }}]:[]
    });
    receive({key:'test',newValue:'["sample"]'});
    assert.deepEqual(calls, [stillSaved ? 'same-card' : 'search']);
  }
});
