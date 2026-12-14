import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const catalog = JSON.parse(readFileSync(new URL('../data/content/starter-v1.json', import.meta.url), 'utf8'));
const manifest = JSON.parse(readFileSync(new URL('../data/content/assets-v1.json', import.meta.url), 'utf8'));
const baseline = JSON.parse(readFileSync(new URL('./fixtures/starter-v1-baseline.json', import.meta.url), 'utf8'));

function countsBy(key) {
  return Object.fromEntries([...Object.entries(Object.groupBy(catalog.entries, (entry) => entry[key]))]
    .map(([name, entries]) => [name, entries.length])
    .sort(([a], [b]) => a.localeCompare(b)));
}

test('starter pack membership, identity, category counts, part-of-speech counts, and order match baseline', () => {
  const ids = catalog.entries.map((entry) => entry.id);
  assert.equal(ids.length, 150);
  assert.deepEqual(ids, baseline.order);
  assert.deepEqual(Object.fromEntries(catalog.entries.map((entry) => [entry.id, {
    lemma: entry.lemma,
    partOfSpeech: entry.partOfSpeech,
  }])), baseline.identities);
  assert.deepEqual(countsBy('category'), baseline.categories);
  assert.deepEqual(countsBy('partOfSpeech'), baseline.partsOfSpeech);
  assert.deepEqual(catalog.entries.filter((entry) => entry.category === 'numbers').map((entry) => ({
    lemma: entry.lemma,
    meaningRu: entry.meaning.ru,
  })), baseline.numbers);
  assert.deepEqual(manifest.assets.map((asset) => asset.id), baseline.order);
});
