import { createHash } from 'node:crypto';
import { cpSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';

const sourceRoot = fileURLToPath(new URL('../../', import.meta.url));

export function createStaticContentValidationRoot() {
  const root = mkdtempSync(join(tmpdir(), 'englishwords-static-content-'));
  const sourcePublic = join(sourceRoot, 'app/public');
  cpSync(sourcePublic, join(root, 'app/public'), {
    recursive: true,
    filter(source) {
      const relativePath = relative(sourcePublic, source).split(sep).join('/');
      return relativePath !== 'assets/animations/webp'
        && !relativePath.startsWith('assets/animations/webp/');
    },
  });
  cpSync(join(sourceRoot, 'data/content'), join(root, 'data/content'), { recursive: true });
  return root;
}

export function plannedContentFixture() {
  const catalog = JSON.parse(readFileSync(join(sourceRoot, 'data/content/starter-v1.json'), 'utf8'));
  const manifest = JSON.parse(readFileSync(join(sourceRoot, 'data/content/assets-v1.json'), 'utf8'));
  const activeEvidence = JSON.parse(readFileSync(join(sourceRoot, 'data/content/pronunciation-evidence-v2.json'), 'utf8'));
  const entries = ['apple', 'book', 'run'].map((lemma) => {
    const entry = catalog.entries.find((row) => row.lemma === lemma);
    if (!entry) throw new Error(`Missing live CMUdict fixture lemma: ${lemma}`);
    return { ...structuredClone(entry), editorialStatus: 'draft', editorialReview: null };
  });
  const entryIds = new Set(entries.map(({ id }) => id));
  const pronunciationEvidence = {
    ...activeEvidence,
    entries: activeEvidence.entries.filter(({ id }) => entryIds.has(id)).map((entry) => structuredClone(entry)),
  };
  const assetById = new Map(manifest.assets.map((asset) => [asset.id, asset]));
  const assets = entries.map(({ id }) => {
    const asset = assetById.get(id);
    if (!asset) throw new Error(`Missing live CMUdict fixture asset: ${id}`);
    return { ...structuredClone(asset), status: 'planned', sha256: null, provenance: null };
  });
  assets.forEach(({ id }) => {
    const entry = entries.find((item) => item.id === id);
    if (entry.visual.assetId !== id) throw new Error(`CMUdict fixture visual mismatch at ${id}`);
  });
  return {
    catalog: { ...catalog, entries },
    manifest: { ...manifest, assets },
    pronunciationEvidence,
    assetBytes: new Map(),
  };
}

export async function decodedWebpFixtures(count) {
  const browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });
  try {
    const page = await browser.newPage();
    const encoded = await page.evaluate(async (numberOfImages) => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const context = canvas.getContext('2d', { alpha: false });
      const images = [];
      for (let index = 0; index < numberOfImages; index += 1) {
        const red = (37 + index * 73) % 256;
        const green = (91 + index * 47) % 256;
        const blue = (149 + index * 29) % 256;
        context.fillStyle = `rgb(${red} ${green} ${blue})`;
        context.fillRect(0, 0, 512, 512);
        context.fillStyle = `rgb(${255 - red} ${255 - green} ${255 - blue})`;
        context.fillRect(index, index, 1, 1);
        const blob = await new Promise((resolve, reject) => canvas.toBlob((value) => {
          if (value) resolve(value);
          else reject(new Error('Chromium could not encode a WebP test fixture'));
        }, 'image/webp', 0.8));
        images.push(await blob.arrayBuffer());
      }
      return images.map((buffer) => {
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (const byte of bytes) binary += String.fromCharCode(byte);
        return btoa(binary);
      });
    }, count);
    return encoded.map((value) => Buffer.from(value, 'base64'));
  } finally {
    await browser.close();
  }
}

export function approveFixtureEntries(fixture, countOrIndexes, imageBytes) {
  const indexes = Array.isArray(countOrIndexes)
    ? countOrIndexes
    : Array.from({ length: countOrIndexes }, (_, index) => index);
  for (const [imageIndex, index] of indexes.entries()) {
    const entry = fixture.catalog.entries[index];
    const asset = fixture.manifest.assets[index];
    const bytes = imageBytes[imageIndex];
    entry.editorialStatus = 'reviewed';
    entry.editorialReview = structuredClone(fixture.pronunciationEvidence.editorialReview);
    asset.status = 'approved';
    asset.sha256 = createHash('sha256').update(bytes).digest('hex');
    asset.provenance = {
      creationMethod: 'programmatic',
      tool: 'Chromium Canvas test fixture generator',
      toolVersion: 'pinned by Playwright',
      referenceId: 'test-fixture-only',
      promptRevision: 'not-applicable',
      reviewer: 'synthetic test fixture',
      reviewedAt: '2026-12-14T00:00:00Z',
    };
    fixture.assetBytes.set(asset.path, bytes);
  }
  return fixture;
}

export function writeFixtureAssets(rootDir, assetBytes) {
  const dataLicensePath = join(rootDir, 'data/content/CMUDICT-LICENSE.txt');
  mkdirSync(dirname(dataLicensePath), { recursive: true });
  copyFileSync(new URL('../../data/content/CMUDICT-LICENSE.txt', import.meta.url), dataLicensePath);
  const licensePath = join(rootDir, 'app/public/licenses/CMUDICT-LICENSE.txt');
  mkdirSync(dirname(licensePath), { recursive: true });
  copyFileSync(new URL('../../app/public/licenses/CMUDICT-LICENSE.txt', import.meta.url), licensePath);
  for (const [path, bytes] of assetBytes) {
    const fullPath = join(rootDir, 'app/public', path);
    mkdirSync(dirname(fullPath), { recursive: true });
    writeFileSync(fullPath, bytes);
  }
}
