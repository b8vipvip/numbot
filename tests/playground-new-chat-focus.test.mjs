import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const source = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
const start = source.indexOf('function playground(');
const end = source.indexOf('function clearChat(', start);
assert.ok(start !== -1 && end > start);

test('starting a new chat focuses the replacement composer, not the detached textarea', () => {
  let elements, focus, clears = 0, draft = 'unsent draft';
  const page = {};
  Object.defineProperty(page, 'innerHTML', {
    set() {
      elements = Object.fromEntries(['#clear', '#composer', '#remove', 'textarea'].map(id => [id, {}]));
      const area = elements.textarea;
      area.focus = () => {focus = area;};
    }
  });
  const render = runInNewContext(source.slice(start, end) + '\nplayground', {
    page, examples: () => [], presets: [], key: 'fixture-key', cfg: {image:false},
    get draft() { return draft; },
    t: zh => zh, showAttachment() {}, drawThread() {}, send() {},
    clearChat() { clears++; draft = ''; },
    $(selector) { return elements[selector === '#composer textarea' ? 'textarea' : selector]; }
  });
  render();
  const original = elements.textarea;
  const button = elements['#clear'];
  focus = button;
  button.onclick();
  assert.equal(clears, 1);
  assert.notEqual(elements.textarea, original);
  assert.equal(elements.textarea.value, '');
  assert.equal(focus, elements.textarea);
});
