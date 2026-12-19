import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createSceneSvg, animationTiming } from '../assets/animation-pilot/v1/preview/scenes.js';
import { inspectAnimatedWebp } from './animation-webp.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pilotDir = join(root, 'assets/animation-pilot/v1');
const staticDir = join(pilotDir, 'benchmark/static');
const animatedDir = join(pilotDir, 'benchmark/animated');
const frameDir = join(pilotDir, 'benchmark/frames');
const qaDir = join(pilotDir, 'benchmark/qa');
rmSync(frameDir, { recursive: true, force: true });
for (const dir of [staticDir, animatedDir, frameDir, qaDir]) mkdirSync(dir, { recursive: true });

const assetManifest = JSON.parse(readFileSync(join(root, 'data/content/assets-v1.json'), 'utf8'));
const approved = new Map(assetManifest.assets.map((asset) => [asset.id, asset]));
const pilotSources = [
  { id: 'ew-0040', lemma: 'clock', master: 'assets/batches/B04/v1/master/ew-0040.png', motion: 'clock' },
  { id: 'ew-0042', lemma: 'eye', master: 'assets/batches/B05/v1/master/ew-0042.png', motion: 'eye' },
  { id: 'ew-0087', lemma: 'drink', master: 'assets/pilot/v1/master/ew-0087.png', motion: null },
  { id: 'ew-0133', lemma: 'three', master: 'assets/pilot/v1/master/ew-0133.png', motion: 'three' },
];
const qualitySamples = [0.65, 0.82, 0.92];
const sizes = [512, 768, 1024];
const encoderArg = process.argv.indexOf('--img2webp');
const img2webp = encoderArg >= 0 ? process.argv[encoderArg + 1] : 'img2webp';
assert.ok(encoderArg < 0 || img2webp, 'Usage: node scripts/animation-pilot-benchmark.mjs [--img2webp /path/to/img2webp]');
const encoderVersionRun = spawnSync(img2webp, ['-version'], { encoding: 'utf8' });
assert.equal(encoderVersionRun.status, 0, `could not read img2webp version: ${encoderVersionRun.stderr || encoderVersionRun.stdout}`);
const encoderVersion = `${encoderVersionRun.stdout}${encoderVersionRun.stderr}`.split(/\r?\n/).filter((line) => line && !line.startsWith('[no output file specified]')).join('; ');
const encoderPathRun = spawnSync('which', [img2webp], { encoding: 'utf8' });
assert.equal(encoderPathRun.status, 0, `could not resolve img2webp executable: ${img2webp}`);
const encoderBinarySha256 = sha256(readFileSync(encoderPathRun.stdout.trim()));
const staticResults = [];
const animationResults = [];

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function round(value, digits = 3) {
  return Number(value.toFixed(digits));
}

async function encodeStatic(page, sourceBase64, size, quality) {
  return page.evaluate(async ({ sourceBase64, size, quality }) => {
    const binary = atob(sourceBase64);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' });
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.fillStyle = '#F7F8FA';
    context.fillRect(0, 0, size, size);
    context.drawImage(bitmap, 0, 0, size, size);
    bitmap.close();
    const start = performance.now();
    const blob = await new Promise((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('WebP canvas encoding failed')), 'image/webp', quality));
    const encodeMs = performance.now() - start;
    const encoded = new Uint8Array(await blob.arrayBuffer());
    let output = '';
    for (const byte of encoded) output += String.fromCharCode(byte);
    return { base64: btoa(output), encodeMs, bytes: encoded.byteLength, width: size, height: size };
  }, { sourceBase64, size, quality });
}

async function renderAnimationFramePng(page, sourceBase64, scene, size, progress) {
  const svg = createSceneSvg(scene, progress);
  return page.evaluate(async ({ sourceBase64, size, svg }) => {
    const binary = atob(sourceBase64);
    const sourceBytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([sourceBytes], { type: 'image/png' }));
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' });
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.fillStyle = '#F7F8FA';
    context.fillRect(0, 0, size, size);
    context.drawImage(bitmap, 0, 0, size, size);
    bitmap.close();
    if (svg) {
      const objectUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      const overlay = new Image();
      overlay.src = objectUrl;
      await overlay.decode();
      context.drawImage(overlay, 0, 0, size, size);
      URL.revokeObjectURL(objectUrl);
    }
    const start = performance.now();
    const blob = await new Promise((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error('PNG frame encoding failed')), 'image/png'));
    const renderMs = performance.now() - start;
    const encoded = new Uint8Array(await blob.arrayBuffer());
    let output = '';
    for (const byte of encoded) output += String.fromCharCode(byte);
    return { base64: btoa(output), renderMs, bytes: encoded.byteLength };
  }, { sourceBase64, size, svg });
}

function runImg2webp(args) {
  const started = performance.now();
  const result = spawnSync(img2webp, args, { cwd: root, encoding: 'utf8' });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, `img2webp failed: ${result.stderr || result.stdout}`);
  return { elapsedMs: performance.now() - started, stdout: result.stdout, stderr: result.stderr };
}

async function measureStaticDecode(page, base64) {
  return page.evaluate(async (base64) => {
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const blob = new Blob([bytes], { type: 'image/webp' });
    const samples = [];
    for (let index = 0; index < 21; index += 1) {
      const start = performance.now();
      const bitmap = await createImageBitmap(blob);
      samples.push(performance.now() - start);
      bitmap.close();
    }
    samples.sort((a, b) => a - b);
    return { medianMs: samples[Math.floor(samples.length / 2)], p95Ms: samples[Math.floor(samples.length * 0.95)], repetitions: samples.length };
  }, base64);
}

async function measureAnimatedDecode(page, base64) {
  return page.evaluate(async (base64) => {
    if (!('ImageDecoder' in window)) {
      const image = new Image();
      image.src = `data:image/webp;base64,${base64}`;
      const start = performance.now();
      await image.decode();
      return {
        supported: true,
        method: 'HTMLImageElement.decode (first frame)',
        width: image.naturalWidth,
        height: image.naturalHeight,
        firstFrameDecodeMs: performance.now() - start,
      };
    }
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const decoder = new ImageDecoder({ data: bytes, type: 'image/webp' });
    await decoder.tracks.ready;
    const track = decoder.tracks.selectedTrack;
    const frameTimes = [];
    let decodedFrames = 0;
    for (let frameIndex = 0; frameIndex < track.frameCount; frameIndex += 1) {
      const start = performance.now();
      const result = await decoder.decode({ frameIndex });
      frameTimes.push(performance.now() - start);
      decodedFrames += 1;
      if (result.image.displayWidth !== result.image.displayHeight) throw new Error('decoded animation frame is not square');
      result.image.close();
    }
    decoder.close();
    frameTimes.sort((a, b) => a - b);
    return {
      supported: true,
      frameCount: track.frameCount,
      decodedFrames,
      medianFrameDecodeMs: frameTimes[Math.floor(frameTimes.length / 2)],
      p95FrameDecodeMs: frameTimes[Math.floor(frameTimes.length * 0.95)],
    };
  }, base64);
}

const browser = await chromium.launch({
  headless: true,
  args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
});

try {
  const page = await browser.newPage();
  await page.setContent('<!doctype html><html><meta charset="utf-8"><body></body></html>');

  for (const source of pilotSources) {
    const approvedAsset = approved.get(source.id);
    assert.equal(approvedAsset?.status, 'approved', `${source.id}: only approved posters may be used as pilot input`);
    const posterPath = join(root, 'app/public', approvedAsset.path);
    const posterBytes = readFileSync(posterPath);
    assert.equal(sha256(posterBytes), approvedAsset.sha256, `${source.id}: poster SHA changed during the pilot`);
    const masterPath = join(root, source.master);
    assert.ok(existsSync(masterPath), `${source.id}: 1024 master is missing`);
    const masterBytes = readFileSync(masterPath);
    assert.equal(masterBytes.readUInt32BE(16), 1024, `${source.id}: master width must be 1024px`);
    assert.equal(masterBytes.readUInt32BE(20), 1024, `${source.id}: master height must be 1024px`);
    const masterBase64 = masterBytes.toString('base64');

    const staticVariants = new Map();
    for (const size of sizes) {
      const qualityList = size === 512 ? qualitySamples : [0.82];
      for (const quality of qualityList) {
        const result = await encodeStatic(page, masterBase64, size, quality);
        const bytes = Buffer.from(result.base64, 'base64');
        const qualityTag = Math.round(quality * 100);
        const filename = `${source.id}-${size}-q${qualityTag}.webp`;
        const path = join(staticDir, filename);
        writeFileSync(path, bytes);
        const decode = await measureStaticDecode(page, result.base64);
        const record = {
          id: source.id,
          size,
          quality,
          format: 'webp',
          path: `assets/animation-pilot/v1/benchmark/static/${filename}`,
          bytes: bytes.length,
          sha256: sha256(bytes),
          encodeMs: round(result.encodeMs),
          decodeMedianMs: round(decode.medianMs),
          decodeP95Ms: round(decode.p95Ms),
          decodeRepetitions: decode.repetitions,
          decodedFrameMiB: round((size * size * 4) / (1024 * 1024), 3),
          approvedPosterPath: approvedAsset.path,
          approvedPosterSha256: approvedAsset.sha256,
          sourceMasterPath: source.master,
          sourceMasterSha256: sha256(masterBytes),
        };
        staticResults.push(record);
        if (quality === 0.82) staticVariants.set(size, { bytes, base64: result.base64, record });
      }
    }

    if (!source.motion) continue;
    for (const size of sizes) {
      const sourceFrameDir = join(frameDir, source.id, String(size));
      mkdirSync(sourceFrameDir, { recursive: true });
      const framePaths = [];
      const sourceFrameRecords = [];
      let frameRenderMs = 0;
      for (let frameIndex = 0; frameIndex < 12; frameIndex += 1) {
        const progress = frameIndex / 12;
        const result = await renderAnimationFramePng(page, masterBase64, source.motion, size, progress);
        frameRenderMs += result.renderMs;
        const framePath = join(sourceFrameDir, `frame-${String(frameIndex + 1).padStart(2, '0')}.png`);
        const frameBytes = Buffer.from(result.base64, 'base64');
        writeFileSync(framePath, frameBytes);
        framePaths.push(framePath);
        sourceFrameRecords.push({ path: `assets/animation-pilot/v1/benchmark/frames/${source.id}/${size}/${framePath.split('/').at(-1)}`, bytes: frameBytes.length, sha256: sha256(frameBytes) });
      }
      const poster = await renderAnimationFramePng(page, masterBase64, source.motion, size, null);
      const posterPath = join(sourceFrameDir, 'poster.png');
      const sourcePosterBytes = Buffer.from(poster.base64, 'base64');
      writeFileSync(posterPath, sourcePosterBytes);
      const filename = `${source.id}-${size}-q82-8fps-pause2s.webp`;
      const outputPath = join(animatedDir, filename);
      const encodeArgs = ['-loop', '0'];
      for (const framePath of framePaths) encodeArgs.push('-lossy', '-q', '82', '-m', '4', '-d', '125', framePath);
      encodeArgs.push('-lossy', '-q', '82', '-m', '4', '-d', String(animationTiming.cyclePauseMs), posterPath, '-o', outputPath);
      const encoding = runImg2webp(encodeArgs);
      const animated = readFileSync(outputPath);
      const animationInfo = inspectAnimatedWebp(animated);
      assert.equal(animationInfo.durationMs, animationTiming.motionDurationMs + animationTiming.cyclePauseMs);
      assert.equal(animationInfo.frameCount, 13);
      const decode = await measureAnimatedDecode(page, animated.toString('base64'));
      animationResults.push({
        id: source.id,
        format: 'animated-webp',
        size,
        quality: 0.82,
        path: `assets/animation-pilot/v1/benchmark/animated/${filename}`,
        bytes: animated.length,
        sha256: sha256(animated),
        frameCount: animationInfo.frameCount,
        durationMs: animationInfo.durationMs,
        motionDurationMs: animationTiming.motionDurationMs,
        cyclePauseMs: animationTiming.cyclePauseMs,
        fpsDuringMotion: animationTiming.framesPerSecond,
        encoder: 'libwebp img2webp 1.5.0, lossy q82, method 4',
        frameRenderTotalMs: round(frameRenderMs),
        posterRenderMs: round(poster.renderMs),
        encoderElapsedMs: round(encoding.elapsedMs),
        sourceFrames: size === 512 ? sourceFrameRecords : [],
        sourcePosterFrame: size === 512 ? { path: `assets/animation-pilot/v1/benchmark/frames/${source.id}/${size}/poster.png`, bytes: sourcePosterBytes.length, sha256: sha256(sourcePosterBytes) } : null,
        sourceFrameRetention: size === 512 ? '512px PNG source frames retained; larger frames are rendered deterministically from the recorded 1024px master and scene code, encoded, then deleted to avoid duplicating multi-megabyte raster sources.' : 'Generated transiently from the same 1024px master and scene code for this benchmark; PNG intermediates deleted after encoding.',
        decode,
        decodedFrameMiB: round((size * size * 4) / (1024 * 1024), 3),
        allFramesDecodedMiB: round((size * size * 4 * animationInfo.frameCount) / (1024 * 1024), 3),
        approvedPosterPath: approvedAsset.path,
        approvedPosterSha256: approvedAsset.sha256,
        sourceMasterPath: source.master,
        sourceMasterSha256: sha256(masterBytes),
      });
      if (size !== 512) rmSync(sourceFrameDir, { recursive: true, force: true });
    }
  }

  const benchmark = {
    task: 'Task 002C-A',
    generatedAt: new Date().toISOString(),
    node: process.version,
    platform: `${os.platform()} ${os.release()} ${os.arch()}`,
    browser: { engine: 'Chromium', version: browser.version(), playwright: JSON.parse(readFileSync(join(root, 'node_modules/playwright/package.json'), 'utf8')).version },
    encoder: { name: 'img2webp', version: encoderVersion, executableSha256: encoderBinarySha256 },
    notes: [
      'Размеры 512/768/1024 и качества 0.65/0.82/0.92 получены из одного сохранённого мастера 1024×1024.',
      'Задержка decode измерена в настольном headless Chromium; это не замер на телефоне или в Telegram WebView.',
      'Объём decoded memory — расчёт размера RGBA-буфера; фактический пик памяти декодера/GPU браузером не открыт.',
      `Анимированный WebP создан через img2webp (${img2webp}); PNG-кадры 512px сохранены, крупные промежуточные кадры можно повторно сгенерировать.`,
      'Воспроизведение WebP отдельно проверяется снимками области кадра в QA-скрипте.',
    ],
    timing: animationTiming,
    staticVariants: staticResults,
    animatedVariants: animationResults,
    totals: {
      currentApprovedStaticPayloadBytes: assetManifest.assets.filter((asset) => asset.status === 'approved').reduce((sum, asset) => sum + readFileSync(join(root, 'app/public', asset.path)).length, 0),
      animatedWebpBytesBySize: Object.fromEntries(sizes.map((size) => [size, animationResults.filter((record) => record.size === size).reduce((sum, record) => sum + record.bytes, 0)])),
      animatedPilotIds: [...new Set(animationResults.map((record) => record.id))],
      staticPosterPilotIds: pilotSources.map((source) => source.id),
    },
  };
  writeFileSync(join(pilotDir, 'benchmark.json'), `${JSON.stringify(benchmark, null, 2)}\n`);
  console.log(JSON.stringify({
    staticVariants: staticResults.length,
    animatedVariants: animationResults.length,
    animatedBytesBySize: benchmark.totals.animatedWebpBytesBySize,
    decoderSupport: animationResults.map(({ id, size, decode }) => ({ id, size, supported: decode.supported, frames: decode.decodedFrames })),
    manifest: 'assets/animation-pilot/v1/benchmark.json',
  }, null, 2));
} finally {
  await browser.close();
}
