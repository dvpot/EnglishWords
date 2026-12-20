import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { catalogEntries } from '../tgcloud/lib/catalog.js';

const source = JSON.parse(readFileSync(new URL('../data/content/starter-v1.json', import.meta.url), 'utf8'));
const manifest = JSON.parse(readFileSync(new URL('../data/content/assets-v1.json', import.meta.url), 'utf8'));

test('server catalog projection matches all 150 approved content IDs and categories', () => {
  const expected = source.entries.map(({ id, category }) => ({ id, category }));
  assert.deepEqual(catalogEntries, expected);
  assert.equal(new Set(catalogEntries.map((entry) => entry.id)).size, 150);
  assert.equal(manifest.assets.filter((asset) => asset.status === 'approved').length, 150);
});
