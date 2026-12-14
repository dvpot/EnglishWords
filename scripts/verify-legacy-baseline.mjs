import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
const baseline = 'cebb699bf9d2b645022f5f413a09e6e8bf9ac53b';
const source = JSON.parse(execFileSync('git', ['show', `${baseline}:words.json`], { cwd: rootDir, encoding: 'utf8' }));
const legacyFixture = JSON.parse(readFileSync(resolve(rootDir, 'data/catalog.json'), 'utf8'));
const sourceById = new Map(source.map((entry) => [Number(entry.id), entry]));
const fixtureById = new Map(legacyFixture.entries.map((entry) => [Number(entry.id), entry]));
const tree = execFileSync('git', ['ls-tree', '-r', '-z', baseline, 'images/'], { cwd: rootDir });
const blobRows = tree.toString('utf8').split('\0').filter(Boolean).map((row) => row.split('\t')[0]);

assert.equal(source.length, 82, 'pinned baseline must contain 82 legacy records');
assert.equal(sourceById.size, 82, 'pinned baseline record IDs must be unique');
assert.equal(legacyFixture.entries.length, 82, 'legacy fixture must retain all 82 entries');
assert.equal(fixtureById.size, 82, 'legacy fixture IDs must be unique');
assert.equal(blobRows.length, 44, 'pinned baseline must contain 44 legacy image blobs');
assert.ok(blobRows.every((row) => row.startsWith('100644 blob ')), 'all legacy image evidence must be Git blobs');

for (const [id, original] of sourceById) {
  const migrated = fixtureById.get(id);
  assert.ok(migrated, `legacy fixture is missing source ID ${id}`);
  for (const field of ['word', 'transcription', 'translation']) {
    assert.equal(migrated[field], original[field], `legacy ${field} changed for ID ${id}`);
  }
}

assert.ok(!existsSync(resolve(rootDir, 'app/public/images')), 'legacy image directory must not be deployable');
console.log(`Legacy evidence verified at ${baseline}: 82/82 records preserved, 44/44 image blobs remain in Git history, legacy image directory absent from app/public.`);
