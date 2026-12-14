import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';

export function plannedContentFixture() {
  const rows = [
    ['ew-9001', 'apple', 'noun', 'food', 'яблоко'],
    ['ew-9002', 'ball', 'noun', 'everyday', 'мяч'],
    ['ew-9003', 'run', 'verb', 'actions', 'бежать'],
  ];
  const entries = rows.map(([id, lemma, partOfSpeech, category, meaning]) => ({
    id,
    lemma,
    partOfSpeech,
    category,
    level: 'starter',
    meaning: { ru: meaning },
    pronunciation: {
      locale: 'en-US',
      ipa: null,
      verificationStatus: 'pending',
      reviewConfidence: null,
    },
    example: { en: `This is ${lemma}.`, ru: `Это слово «${meaning}».` },
    visual: { assetId: id, brief: `Synthetic test fixture for ${lemma}; not production artwork.` },
    editorialStatus: 'draft',
    editorialReview: null,
  }));
  const pronunciationEvidence = {
    schemaVersion: 1,
    redistributionStatus: 'approved',
    entries: entries.map(({ id, lemma, pronunciation }) => ({
      id,
      verificationStatus: pronunciation.verificationStatus,
      reviewConfidence: pronunciation.reviewConfidence,
      transcription: {
        sourceIPA: null,
        alternatives: [],
        selectedSourceIPA: null,
        normalizedIPA: null,
        normalization: [],
      },
      source: {
        site: 'Test fixture',
        title: lemma,
        url: 'https://example.invalid/test-fixture',
        revisionId: 1,
        accessedAt: '2026-12-14',
        variety: 'not applicable',
        license: 'synthetic test fixture',
        reuseStatus: 'cleared',
        method: 'Synthetic fixture only; not a pronunciation source.',
        corroboration: [],
      },
    })),
  };
  const assets = entries.map(({ id }) => ({
    id,
    path: `assets/vocabulary/${id}.webp`,
    status: 'planned',
    width: 512,
    height: 512,
    format: 'webp',
    sha256: null,
    provenance: null,
  }));
  return {
    catalog: {
      schemaVersion: 2,
      catalogVersion: 'test-fixture-v1',
      languagePair: { source: 'en', target: 'ru' },
      selection: 'synthetic test fixture; not production content',
      entries,
    },
    manifest: { schemaVersion: 1, styleVersion: 'test-fixture-v1', assets },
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
    const pronunciationEvidence = fixture.pronunciationEvidence.entries.find(({ id }) => id === entry.id);
    const bytes = imageBytes[imageIndex];
    entry.editorialStatus = 'reviewed';
    entry.pronunciation.ipa = '/ˈtɛst/';
    entry.pronunciation.verificationStatus = 'verified';
    entry.pronunciation.reviewConfidence = 'high';
    pronunciationEvidence.verificationStatus = 'verified';
    pronunciationEvidence.reviewConfidence = 'high';
    pronunciationEvidence.transcription = {
      sourceIPA: '/ˈtɛst/',
      alternatives: [],
      selectedSourceIPA: '/ˈtɛst/',
      normalizedIPA: '/ˈtɛst/',
      normalization: [],
    };
    entry.editorialReview = {
      reviewer: 'synthetic test fixture',
      source: 'synthetic test fixture; not an editorial source',
      reviewedAt: '2026-12-14T00:00:00Z',
    };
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
  const licensePath = join(rootDir, 'app/public/licenses/CMUDICT-LICENSE.txt');
  mkdirSync(dirname(licensePath), { recursive: true });
  copyFileSync(new URL('../../app/public/licenses/CMUDICT-LICENSE.txt', import.meta.url), licensePath);
  for (const [path, bytes] of assetBytes) {
    const fullPath = join(rootDir, 'app/public', path);
    mkdirSync(dirname(fullPath), { recursive: true });
    writeFileSync(fullPath, bytes);
  }
}
