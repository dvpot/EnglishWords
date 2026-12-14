import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { approvedAssetPath, isCurrentImageRequest, pickEntry, toCard } from '../app/src/engine.js';
import { initializeTelegram } from '../app/src/platform.js';
import { inspectWebp, validateContent } from '../scripts/content-validation.mjs';

const rootDir = fileURLToPath(new URL('..', import.meta.url));
const catalog = JSON.parse(readFileSync(new URL('../data/content/starter-v1.json', import.meta.url), 'utf8'));
const manifest = JSON.parse(readFileSync(new URL('../data/content/assets-v1.json', import.meta.url), 'utf8'));

function minimalWebpFixture() {
  const webp = Buffer.alloc(26);
  webp.write('RIFF', 0);
  webp.writeUInt32LE(webp.length - 8, 4);
  webp.write('WEBP', 8);
  webp.write('VP8L', 12);
  webp.writeUInt32LE(5, 16);
  webp[20] = 0x2f;
  webp[21] = 0xff;
  webp[22] = 0xc1;
  webp[23] = 0x7f;
  return webp;
}

test('validates the 150-entry draft catalog and one-to-one planned asset manifest', () => {
  const summary = validateContent({ catalog, manifest, rootDir, mode: 'draft' });

  assert.equal(summary.entryCount, 150);
  assert.equal(summary.assetCount, 150);
  assert.equal(summary.draftEntryCount, 150);
  assert.equal(summary.nullIpaCount, 150);
  assert.equal(summary.plannedAssetCount, 150);
});

test('release validation rejects draft entries and missing unapproved assets', () => {
  assert.throws(
    () => validateContent({ catalog, manifest, rootDir, mode: 'release' }),
    (error) => error.name === 'ContentValidationError'
      && error.errors.some((message) => message.includes('ew-0001') && message.includes('draft'))
      && error.errors.some((message) => message.includes('ew-0001') && message.includes('planned'))
      && error.errors.some((message) => message.includes('ew-0001') && message.includes('missing'))
  );
});

test('release validation requires recorded editorial review evidence', () => {
  const partiallyReviewed = structuredClone(catalog);
  partiallyReviewed.entries[0].editorialStatus = 'reviewed';
  assert.throws(
    () => validateContent({ catalog: partiallyReviewed, manifest, rootDir, mode: 'release' }),
    (error) => error.errors.some((message) => message.includes('ew-0001') && message.includes('review evidence'))
  );
});

test('rejects catalog schema errors and broken catalog-to-manifest references', () => {
  const invalidCatalog = structuredClone(catalog);
  invalidCatalog.entries[0].meaning.ru = '';
  assert.throws(() => validateContent({ catalog: invalidCatalog, manifest, rootDir, mode: 'draft' }));

  const invalidManifest = structuredClone(manifest);
  invalidManifest.assets[0].path = '../images/apple.jpg';
  assert.throws(() => validateContent({ catalog, manifest: invalidManifest, rootDir, mode: 'draft' }));
});

test('reads WebP dimensions from the image header and rejects malformed files', () => {
  const webp = minimalWebpFixture();
  assert.deepEqual(inspectWebp(webp), { width: 512, height: 512 });
  assert.throws(() => inspectWebp(Buffer.from('not a WebP image')));
});

test('validates a reviewed WebP fixture and its checksum without approving a production asset', (t) => {
  const fixtureRoot = mkdtempSync(join(tmpdir(), 'englishwords-assets-'));
  t.after(() => rmSync(fixtureRoot, { recursive: true, force: true }));
  const webp = minimalWebpFixture();
  const fixtureManifest = structuredClone(manifest);
  const asset = fixtureManifest.assets[0];
  asset.status = 'approved';
  asset.sha256 = createHash('sha256').update(webp).digest('hex');
  asset.provenance = {
    creationMethod: 'programmatic',
    tool: 'test fixture only',
    toolVersion: '1',
    referenceId: 'unit-test',
    promptRevision: 'not-applicable',
    reviewer: 'test fixture',
    reviewedAt: '2026-12-14T00:00:00Z',
  };
  const assetPath = join(fixtureRoot, 'app/public', asset.path);
  mkdirSync(join(assetPath, '..'), { recursive: true });
  writeFileSync(assetPath, webp);

  const summary = validateContent({ catalog, manifest: fixtureManifest, rootDir: fixtureRoot, mode: 'draft' });
  assert.equal(summary.approvedAssetCount, 1);
  assert.equal(summary.plannedAssetCount, 149);

  asset.sha256 = '0'.repeat(64);
  assert.throws(
    () => validateContent({ catalog, manifest: fixtureManifest, rootDir: fixtureRoot, mode: 'draft' }),
    (error) => error.errors.some((message) => message.includes('SHA-256'))
  );
});

test('random choice avoids an immediate repeat using stable IDs', () => {
  assert.equal(pickEntry([], 'ew-0001'), null);
  assert.equal(pickEntry([{ id: 'ew-0001' }], 'ew-0001').id, 'ew-0001');
  assert.equal(pickEntry([{ id: 'ew-0001' }, { id: 'ew-0002' }], 'ew-0001', () => 0).id, 'ew-0002');
});

test('maps the new catalog fields into the existing flashcard shape without inventing IPA', () => {
  assert.deepEqual(toCard(catalog.entries[0]), {
    id: 'ew-0001',
    lemma: 'mother',
    meaning: 'мама',
    ipa: null,
    exampleEn: 'My mother is at home.',
    exampleRu: 'Моя мама дома.',
    assetId: 'ew-0001',
  });
});

test('only exposes a locally approved illustration path to the flashcard', () => {
  assert.equal(approvedAssetPath(catalog.entries[0], manifest), null);
  const approved = structuredClone(manifest);
  approved.assets[0].status = 'approved';
  assert.equal(approvedAssetPath(catalog.entries[0], approved), 'assets/vocabulary/ew-0001.webp');
});

test('ignores an image error from a previous card render', () => {
  assert.equal(isCurrentImageRequest(4, 5, 'ew-0001', 'ew-0002'), false);
  assert.equal(isCurrentImageRequest(5, 5, 'ew-0002', 'ew-0002'), true);
});

test('initializes Telegram when available and falls back cleanly in a browser', () => {
  let readyCalls = 0;
  const username = initializeTelegram({
    ready() { readyCalls += 1; },
    initDataUnsafe: { user: { first_name: 'Alex' } },
  });
  assert.equal(username, 'Alex');
  assert.equal(readyCalls, 1);
  assert.equal(initializeTelegram(undefined), null);
});
