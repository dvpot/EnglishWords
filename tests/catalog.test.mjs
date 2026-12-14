import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { pickEntry } from '../app/src/engine.js';
const catalog = JSON.parse(readFileSync(new URL('../data/catalog.json', import.meta.url), 'utf8'));
test('migration baseline and visual paths', () => {
  assert.equal(catalog.schemaVersion, 1);
  assert.equal(catalog.entries.length, 82);
  assert.equal(new Set(catalog.entries.map(e => e.id)).size, 82);
  assert.equal(readdirSync(new URL('../app/public/images/', import.meta.url)).length, 44);
  for (const e of catalog.entries) {
    assert.ok(e.word && e.translation && e.transcription && e.category);
    assert.ok(['image','color','number','text'].includes(e.visual.kind));
    if (e.visual.kind === 'image') assert.ok(existsSync(new URL('../app/public/' + e.visual.src, import.meta.url)), e.visual.src);
  }
  assert.deepEqual(catalog.entries.filter(e => e.word === 'orange').map(e => e.visual.kind), ['image','color']);
});
test('random choice avoids immediate repeat', () => {
  assert.equal(pickEntry([], 1), null);
  assert.equal(pickEntry([{id:1}], 1).id, 1);
  assert.equal(pickEntry([{id:1},{id:2}], 1, () => 0).id, 2);
});
