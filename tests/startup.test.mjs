import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const read = path => readFile(new URL('../public/products/' + path, import.meta.url), 'utf8');
const [html, catalog, directory, app] = await Promise.all(
  ['index.html', 'catalog.js', 'directory.js', 'app.js'].map(read)
);

test('a missing startup script leaves a public directory link available', () => {
  const fallback = html.match(/<p id="catalog-fallback">([^<]*<a [^>]+>[^<]+<\/a>[^<]*)<\/p>/);
  assert.match(fallback?.[1] || '', /href="https:\/\/github\.com\/b8vipvip\?tab=repositories"/);
  for (const loaded of [catalog, directory, '']) {
    const context = {};
    runInNewContext(loaded, context);
    assert.doesNotThrow(() => runInNewContext(app, context));
  }
});
