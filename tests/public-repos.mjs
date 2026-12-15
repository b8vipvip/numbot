// Public catalog audit. No token, personal profile or private repository access.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import '../public/products/catalog.js';

async function publicRepos() {
  const rows = [];
  for (let page = 1; ; page++) {
    const url = `https://api.github.com/users/b8vipvip/repos?type=owner&sort=full_name&per_page=100&page=${page}`;
    const response = await fetch(url, {signal: AbortSignal.timeout(15000)});
    assert.ok(response.ok, `GitHub returned ${response.status}`);
    const items = await response.json();
    rows.push(...items);
    if (items.length < 100) return rows;
  }
}

const rows = process.argv[2] ? JSON.parse(await readFile(process.argv[2], 'utf8')) : await publicRepos();
assert.ok(rows.length > 0 && rows.every(row =>
  row.owner.login === 'b8vipvip' && row.private === false && row.visibility === 'public' &&
  typeof row.name === 'string' && typeof row.fork === 'boolean'
), 'Expected only public, owner-scoped repository metadata');
const repos = new Map(rows.map(row => [row.name, row.fork]));
const catalog = globalThis.numbotCatalog;
assert.equal(rows.length, repos.size);
assert.equal(catalog.length, repos.size, 'Repository count changed. Review public catalog before publishing.');
for (const item of catalog) {
  assert.ok(repos.has(item.name), 'Catalog includes a name missing from the public list');
  assert.equal(Boolean(item.fork), repos.get(item.name), 'Fork status changed');
  repos.delete(item.name);
}
assert.equal(repos.size, 0);
console.log('Verified public entries:', catalog.length, 'Forks:', rows.filter(item => item.fork).length);
