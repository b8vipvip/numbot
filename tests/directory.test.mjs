import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/products/catalog.js';
import '../public/products/directory.js';

const {makeCatalog, directoryHash, productHash, compareHash, groups, pageSize} = globalThis.numbotDirectory;
const items = globalThis.numbotCatalog;
const {matches, names, readFilters, parseOverlay} = makeCatalog(items);
const products = (options, saved = []) => matches({...readFilters(''), ...options}, new Set(saved)).map(p => p.name);

test('default ranking and category totals partition the public snapshot', () => {
  assert.deepEqual(products({}), items.map(p => p.name));
  const grouped = groups.slice(1).flatMap(group => products({group}));
  assert.deepEqual(grouped.sort(), products({}).sort());
  assert.deepEqual(products({original:true}), items.filter(p => !p.fork).map(p => p.name));
});

test('search handles width, spelling, multiple keywords, audiences and platforms', () => {
  assert.equal(products({query:'ＧｐＴｗｏｒｋ'})[0], 'GPTWork');
  assert.equal(products({query:'qN-bot'})[0], 'qnbot');
  assert.equal(products({query:'auto-gpt'})[0], 'Auto-GPT');
  assert.deepEqual(products({query:'淘宝   WINDOWS',group:'电商运营'}), ['qnbot']);
  assert.deepEqual(products({query:'千牛',group:'AI 助手'}), []);
  assert.deepEqual(products({query:'千牛',order:'az'}), ['qianniu-ai-copilot','qnbot']);
  assert.deepEqual(products({query:'千牛',order:'za'}), ['qnbot','qianniu-ai-copilot']);
});

test('bookmark data is deduplicated and never creates catalog entries', () => {
  const saved = names(['qnbot','not-listed','qnbot',42,'rustdesk',{}]);
  assert.deepEqual(saved, ['qnbot','rustdesk']);
  assert.deepEqual(names({qnbot:true}), []);
  assert.deepEqual(products({saved:true}), []);
  assert.deepEqual(products({saved:true, original:true}, saved), ['qnbot']);
  assert.deepEqual(products({saved:true, group:'基础设施'}, saved), ['rustdesk']);
});

test('filters and pagination round-trip through the fragment', () => {
  const filters = {group:'AI 助手', query:'模型 & AI + # ? /', original:true, saved:true, order:'za', limit:24};
  const hash = directoryHash(filters);
  assert.deepEqual(readFilters(hash), filters);
  assert.equal(directoryHash(readFilters('')), '#products');
  assert.equal(readFilters('#products?limit=99999').limit, items.length);
  const reset = readFilters('#products?order=wrong&group=bad&limit=-1&q=' + 'a'.repeat(300));
  assert.equal(reset.limit, pageSize);
  assert.equal(reset.query.length, 120);
  assert.equal(reset.order,'best');
  assert.equal(reset.group,groups[0]);
});

test('every item, including similar names, resolves to the exact record', () => {
  for (const item of items) assert.equal(parseOverlay(productHash(item.name)).item, item);
  for (const hash of ['#product/%E0%A4', '#product/unknown', '#product/__proto__', '#product/a%2Fb'])
    assert.deepEqual(parseOverlay(hash), {invalid:true});
  assert.equal(parseOverlay('#products?saved=1'), null);
});

test('shareable comparisons contain exactly two or three distinct public names', () => {
  for (const list of [['qnbot','koshop'],['GPTWork','qnbot','chat2api']])
    assert.deepEqual(parseOverlay(compareHash(list)), {list});
  for (const list of [[],['qnbot'],['qnbot','qnbot'],['GPTWork','qnbot','unknown'],
    ['qnbot','GPTWork','koshop','chat2api'],['koshop','qnbot','koshop']])
    assert.deepEqual(parseOverlay(compareHash(list)), {invalid:true});
});
