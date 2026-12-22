import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveApprovedSvgAnimation, verifyPosterBytes, verifySvgBytes } from '../app/src/svg-animation.js';

const animationManifest = JSON.parse(readFileSync(new URL('../data/content/animations-v1.json', import.meta.url), 'utf8'));
const staticManifest = JSON.parse(readFileSync(new URL('../data/content/assets-v1.json', import.meta.url), 'utf8'));
const cryptoRef = globalThis.crypto;

test('SVG runtime allowlist binds each approved scene to its exact poster and timing', () => {
  const clock = resolveApprovedSvgAnimation('ew-0040', animationManifest, staticManifest);
  const three = resolveApprovedSvgAnimation('ew-0133', animationManifest, staticManifest);

  assert.deepEqual({
    scenePath: clock.path,
    sceneSha: clock.sha256,
    posterPath: clock.posterPath,
    posterSha: clock.posterSha256,
    delay: clock.autoplayDelayMs,
    transition: clock.transitionDurationMs,
    hold: clock.terminalHoldMs,
  }, {
    scenePath: 'assets/animations/ew-0040-clock.svg',
    sceneSha: '932e722d3689c5c19fa2256689e7b228ac02f0dd5bc1607a40dfc245dcb2f6e9',
    posterPath: 'assets/vocabulary/ew-0040.webp',
    posterSha: '9c578c2876ee1bdf3294f611b532cc8e38b0e36f12d6140011714fd92c8d3e6b',
    delay: 400,
    transition: 1000,
    hold: 1000,
  });
  assert.equal(three.autoplayDelayMs, 400);
  assert.equal(three.transitionDurationMs, 1200);
  assert.equal(three.terminalHoldMs, 1200);
  assert.equal(resolveApprovedSvgAnimation('ew-0117', animationManifest, staticManifest), null);
});

test('SVG runtime fails closed when scene, poster, status, or timing binding changes', () => {
  const changedScene = structuredClone(animationManifest);
  changedScene.entries[0].animation.sha256 = '0'.repeat(64);
  assert.equal(resolveApprovedSvgAnimation('ew-0040', changedScene, staticManifest), null);

  const changedPoster = structuredClone(animationManifest);
  changedPoster.entries[0].poster.sha256 = '0'.repeat(64);
  assert.equal(resolveApprovedSvgAnimation('ew-0040', changedPoster, staticManifest), null);

  const changedTiming = structuredClone(animationManifest);
  changedTiming.entries[0].timeline.autoplayDelayMs = 399;
  assert.equal(resolveApprovedSvgAnimation('ew-0040', changedTiming, staticManifest), null);

  const changedStatic = structuredClone(staticManifest);
  changedStatic.assets.find((asset) => asset.id === 'ew-0040').sha256 = '0'.repeat(64);
  assert.equal(resolveApprovedSvgAnimation('ew-0040', animationManifest, changedStatic), null);
});

test('SVG runtime checks exact file length and SHA-256 before returning scene text', async () => {
  const binding = resolveApprovedSvgAnimation('ew-0040', animationManifest, staticManifest);
  const bytes = readFileSync(new URL('../app/public/assets/animations/ew-0040-clock.svg', import.meta.url));

  assert.equal(await verifySvgBytes(bytes, binding, cryptoRef), bytes.toString('utf8'));
  assert.equal(await verifySvgBytes(Buffer.concat([bytes, Buffer.from(' ')]), binding, cryptoRef), null);
  assert.equal(await verifySvgBytes(Buffer.from('<svg/>'), binding, cryptoRef), null);
  assert.equal(await verifySvgBytes(bytes, binding, null), null);
});

test('SVG runtime verifies the actual displayed poster bytes against the approved SHA', async () => {
  const binding = resolveApprovedSvgAnimation('ew-0040', animationManifest, staticManifest);
  const approved = readFileSync(new URL('../app/public/assets/vocabulary/ew-0040.webp', import.meta.url));
  const otherApprovedPoster = readFileSync(new URL('../app/public/assets/vocabulary/ew-0133.webp', import.meta.url));

  assert.equal(await verifyPosterBytes(approved, binding, cryptoRef), true);
  assert.equal(await verifyPosterBytes(otherApprovedPoster, binding, cryptoRef), false);
  assert.equal(await verifyPosterBytes(approved, binding, null), false);
});

test('SVG runtime binds all candidate bytes to the independent candidate source hashes', () => {
  for (const [id, path] of [
    ['ew-0040', '../assets/animation-pilot/002c-b/v1/ew-0040-clock/clock-tick.svg'],
    ['ew-0133', '../assets/animation-pilot/002c-b/v1/ew-0133-three/three-count.svg'],
  ]) {
    const candidate = readFileSync(new URL(path, import.meta.url));
    const imported = readFileSync(new URL(`../app/public/assets/animations/${id === 'ew-0040' ? 'ew-0040-clock' : 'ew-0133-three'}.svg`, import.meta.url));
    assert.deepEqual(imported, candidate, `${id} production bytes must remain identical to the reviewed source`);
  }
});
