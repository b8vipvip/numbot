import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const app = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');

async function fixture() {
  const readers = [], elements = new Map(), requests = [];
  const node = name => {
    if (!elements.has(name)) elements.set(name, {
      hidden: true, value: '', textContent: '', isConnected: true,
      classList: {toggle() {}}, replaceChildren() {}, addEventListener() {},
      focus() {}, scrollIntoView() {}, querySelector: node,
      removeAttribute(name) { delete this[name]; },
    });
    return elements.get(name);
  };
  class Reader {
    readAsDataURL(file) { this.file = file; readers.push(this); }
    finish() { this.result = this.file.syntheticData; this.onload(); }
  }
  await runInNewContext(`(async () => {
  ${app}
  cfg = {...cfg, live: true, image: true}
  key = 'synthetic fixture only'
  playground()
})()`, {
    document: {
      querySelector: node,
      querySelectorAll: () => [],
      documentElement: {hasAttribute: () => true},
      addEventListener() {},
    },
    matchMedia: () => ({matches: false, addEventListener() {}}),
    location: {hash: '#play'},
    window: {addEventListener() {}, scrollTo() {}},
    localStorage: {getItem: () => null},
    FileReader: Reader,
    setTimeout() {}, clearTimeout() {},
    AbortController, Blob, TextDecoderStream, ReadableStream, TextEncoder,
    async fetch(path, opts) {
      assert.equal(path, '/v1/chat/completions');
      requests.push(JSON.parse(opts.body));
      return {ok: true, body: new ReadableStream({start(controller) {
        controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"mock"}}]}\n\ndata: [DONE]\n\n'));
        controller.close();
      }})};
    },
  });
  const select = (id, type = 'image/png') => {
    const el = node('#file');
    el.files = [{type, size: 12, syntheticData: 'data:image/png;base64,' + id}];
    el.onchange({target: el});
    return readers.at(-1);
  };
  return { node, select, requests };
}

test('a slow earlier image cannot displace the latest selection', async () => {
  const f = await fixture();
  const first = f.select('first');
  const newer = f.select('newer');
  newer.finish();
  assert.match(f.node('#attached img').src, /newer$/);
  first.finish();
  assert.match(f.node('#attached img').src, /newer$/);
});

test('removing an attachment cancels a pending replacement', async () => {
  const f = await fixture();
  f.select('shown').finish();
  assert.equal(f.node('#attached').hidden, false);
  const delayed = f.select('delayed');
  f.node('#remove').onclick();
  delayed.finish();
  assert.equal(f.node('#attached').hidden, true);
  assert.equal(f.node('#attached img').src, undefined);
});

test('a read pending when Send starts cannot become the next draft attachment', async () => {
  const f = await fixture();
  const delayed = f.select('late');
  f.node('textarea').value = 'synthetic request';
  f.node('textarea').oninput();
  await f.node('#composer').onsubmit({preventDefault() {}});
  assert.equal(f.requests[0].messages[0].content, 'synthetic request');
  delayed.finish();
  assert.equal(f.node('#attached').hidden, true);
});

test('a single completed image still appears and can be removed', async () => {
  const f = await fixture();
  f.select('one').finish();
  assert.match(f.node('#attached img').src, /one$/);
  f.node('#remove').onclick();
  assert.equal(f.node('#attached').hidden, true);
});
