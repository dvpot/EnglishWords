import Ajv2020 from 'ajv/dist/2020.js';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const candidateRoot = 'assets/animation-pilot/002c-b/v1';
const expectedIds = ['ew-0040', 'ew-0133'];
const expectedById = {
  'ew-0040': {
    lemma: 'clock', meaningRu: 'часы', sceneId: 'clock-tick-v2', revision: '2.1.0',
    sceneDir: 'ew-0040-clock', candidateName: 'clock-tick.svg', productionPath: 'app/public/assets/animations/ew-0040-clock.svg',
    posterPath: 'app/public/assets/vocabulary/ew-0040.webp',
    posterSha256: '9c578c2876ee1bdf3294f611b532cc8e38b0e36f12d6140011714fd92c8d3e6b',
    posterBytes: 10964, artworkPath: 'assets/batches/B04/v1/master/ew-0040.png',
    artworkSha256: '7cd6acac24ab44f9f2fc438c616ba9377f277a26a6725822cdacadc397c37d8f',
    frameDurationsMs: [250, 250, 250, 250, 1000], transitionDurationMs: 1000, terminalHoldMs: 1000,
  },
  'ew-0133': {
    lemma: 'three', meaningRu: 'три', sceneId: 'three-count-v2', revision: '2.0.0',
    sceneDir: 'ew-0133-three', candidateName: 'three-count.svg', productionPath: 'app/public/assets/animations/ew-0133-three.svg',
    posterPath: 'app/public/assets/vocabulary/ew-0133.webp',
    posterSha256: '8ae3ee5bbc8f3eac2431a1e73405b9f1b3f654369ecb0b214da1ec12bef22b1e',
    posterBytes: 9024, artworkPath: 'assets/pilot/v1/master/ew-0133.png',
    artworkSha256: '00116e328efbcdf95b2fd44d6ed909ffb608b0059b39892a19668770d8eed51f',
    frameDurationsMs: [400, 400, 400, 1200], transitionDurationMs: 1200, terminalHoldMs: 1200,
  },
};

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const stableJson = (value) => `${JSON.stringify(value, null, 2)}\n`;

function insideRepo(root, path) {
  const absolute = resolve(root, path);
  const relativePath = relative(resolve(root), absolute);
  return relativePath !== '..' && !relativePath.startsWith(`..${sep}`);
}

function readSafe(root, path, label, errors) {
  if (typeof path !== 'string' || !path || path.includes('..') || !insideRepo(root, path)) {
    errors.push(`${label}: unsafe or production path (${path})`);
    return null;
  }
  const absolute = resolve(root, path);
  if (!existsSync(absolute)) {
    errors.push(`${label}: missing file (${path})`);
    return null;
  }
  let current = resolve(root);
  for (const part of relative(resolve(root), absolute).split(sep)) {
    current = resolve(current, part);
    try {
      if (lstatSync(current).isSymbolicLink()) {
        errors.push(`${label}: symlink is not allowed (${path})`);
        return null;
      }
    } catch {
      errors.push(`${label}: unreadable path (${path})`);
      return null;
    }
  }
  try {
    return readFileSync(absolute);
  } catch {
    errors.push(`${label}: unreadable file (${path})`);
    return null;
  }
}

function readJson(root, path, label, errors) {
  const bytes = readSafe(root, path, label, errors);
  if (!bytes) return null;
  try {
    return JSON.parse(bytes.toString('utf8'));
  } catch (error) {
    errors.push(`${label}: invalid JSON (${error.message})`);
    return null;
  }
}

export function validateMarkupAllowlist(svg, id) {
  const errors = [];
  if (Buffer.byteLength(svg) > 16 * 1024) errors.push(`${id}: SVG exceeds the 16 KiB candidate limit`);
  if (/<!(?:DOCTYPE|ENTITY)|<script\b|<foreignObject\b|\bon[a-z]+\s*=|\b(?:href|src)\s*=|url\s*\(|@import|javascript:|data:/i.test(svg)) {
    errors.push(`${id}: SVG contains an active, external, or embedded resource reference`);
  }
  const styleMatches = [...svg.matchAll(/<style>([\s\S]*?)<\/style>/g)];
  if (styleMatches.length !== 1) errors.push(`${id}: SVG must contain exactly one inline style element`);
  const style = styleMatches[0]?.[1] ?? '';
  const compactStyle = style.trim().replace(/\s+/g, ' ').replace(/\s*([{}:;,])\s*/g, '$1');
  const markup = svg.replace(/<style>[\s\S]*?<\/style>/, '');
  if (/<style\b|<\/style/i.test(markup)) errors.push(`${id}: malformed style element`);
  const tagPattern = /<\/?([A-Za-z][\w:-]*)\b([^>]*)>/g;
  const tagNames = [];
  let stripped = markup;
  for (const match of markup.matchAll(tagPattern)) {
    const [full, name, attrText] = match;
    tagNames.push(name);
    if (!['svg', 'g', 'line', 'circle', 'rect'].includes(name)) errors.push(`${id}: disallowed SVG element <${name}>`);
    if (name === 'style') errors.push(`${id}: style element was not isolated from SVG markup`);
    const closing = full.startsWith('</');
    if (!closing) {
      const allowedAttributes = {
        svg: new Set(['xmlns', 'width', 'height', 'viewBox', 'role', 'aria-hidden', 'focusable', 'class', 'data-scene-id']),
        g: new Set(['class', 'opacity']),
        line: new Set(['x1', 'y1', 'x2', 'y2', 'stroke', 'stroke-width', 'stroke-linecap']),
        circle: new Set(['cx', 'cy', 'r', 'fill']),
        rect: new Set(['x', 'y', 'width', 'height', 'rx', 'fill', 'fill-opacity', 'stroke', 'stroke-width']),
      }[name] ?? new Set();
      const attributes = [...attrText.matchAll(/([A-Za-z_:][\w:.-]*)\s*=\s*"([^"]*)"/g)];
      let remaining = attrText.replace(/([A-Za-z_:][\w:.-]*)\s*=\s*"([^"]*)"/g, '').replace(/\/$/, '').trim();
      if (remaining) errors.push(`${id}: malformed or unquoted SVG attribute`);
      for (const [, attribute, value] of attributes) {
        if (!allowedAttributes.has(attribute)) errors.push(`${id}: disallowed SVG attribute ${attribute}`);
        if (/javascript:|url\s*\(|<|>/i.test(value)) errors.push(`${id}: unsafe SVG attribute value`);
      }
      stripped = stripped.replace(full, '');
    } else {
      stripped = stripped.replace(full, '');
    }
  }
  if (stripped.trim()) errors.push(`${id}: SVG contains text or unparsed markup outside allowlisted elements`);
  if (tagNames.filter((name) => name === 'svg').length !== 2) errors.push(`${id}: SVG root must have one opening and one closing tag`);
  if (!/^\s*<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"[^>]*width="512"[^>]*height="512"[^>]*viewBox="0 0 512 512"/s.test(svg)) {
    errors.push(`${id}: SVG root must use the expected namespace and 512px coordinate system`);
  }
  if (/\b(?:infinite|alternate|reverse)\b/i.test(style)) errors.push(`${id}: SVG animation must be one forward pass`);
  if (id === 'ew-0040') {
    const expectedStyle = '.ew-clock-hand{opacity:0;}.ew-svg-scene.is-playing .ew-clock-hand{opacity:1;transform-box:view-box;transform-origin:256px 250px;animation:ew-clock-tick 1000ms linear 1 both;}@keyframes ew-clock-tick{from{transform:rotate(0deg);}to{transform:rotate(6deg);}}';
    if (compactStyle !== expectedStyle) errors.push(`${id}: inline CSS differs from the exact clock animation allowlist`);
    if (!style.includes('animation: ew-clock-tick 1000ms linear 1 both;')
        || !style.includes('from { transform: rotate(0deg); }')
        || !style.includes('to { transform: rotate(6deg); }')) errors.push(`${id}: clock must make a single 0-to-6-degree clockwise sweep in 1000ms`);
    if (tagNames.filter((name) => name === 'line').length !== 1 || tagNames.filter((name) => name === 'circle').length !== 1
        || tagNames.filter((name) => name === 'rect').length !== 0
        || JSON.stringify([...svg.matchAll(/<g\b[^>]*>/g)].map(([tag]) => tag)) !== JSON.stringify(['<g class="ew-clock-hand">'])
        || !svg.includes('x1="256" y1="250" x2="256" y2="114"')
        || !svg.includes('transform-origin: 256px 250px;')
        || !svg.includes('stroke="#D9485F" stroke-width="3.5" stroke-linecap="round"')
        || !svg.includes('cx="256" cy="250" r="4" fill="#D9485F"')
        || !svg.includes('data-scene-id="clock-tick-v2"')) errors.push(`${id}: clock overlay geometry or visual treatment differs from the allowlisted pivot and tip`);
  } else if (id === 'ew-0133') {
    const expectedStyle = '.ew-svg-scene.is-playing .ew-apple-left{transform-box:fill-box;transform-origin:center;animation:ew-three-highlight 400ms ease-out 0ms 1 both;}.ew-svg-scene.is-playing .ew-apple-center{transform-box:fill-box;transform-origin:center;animation:ew-three-highlight 400ms ease-out 400ms 1 both;}.ew-svg-scene.is-playing .ew-apple-right{transform-box:fill-box;transform-origin:center;animation:ew-three-highlight 400ms ease-out 800ms 1 both;}@keyframes ew-three-highlight{from{opacity:0;transform:scale(0.98);}to{opacity:1;transform:scale(1);}}';
    if (compactStyle !== expectedStyle) errors.push(`${id}: inline CSS differs from the exact three-apple animation allowlist`);
    const targetRects = [
      'x="27" y="171" width="146" height="174"',
      'x="179" y="171" width="152" height="174"',
      'x="337" y="171" width="148" height="174"',
    ];
    const expectedGroups = [
      '<g class="ew-apple-left" opacity="0">',
      '<g class="ew-apple-center" opacity="0">',
      '<g class="ew-apple-right" opacity="0">',
    ];
    const actualGroups = [...svg.matchAll(/<g\b[^>]*>/g)].map(([tag]) => tag);
    if (tagNames.filter((name) => name === 'rect').length !== 3 || tagNames.filter((name) => name === 'line').length !== 0
        || tagNames.filter((name) => name === 'circle').length !== 0
        || JSON.stringify(actualGroups) !== JSON.stringify(expectedGroups)
        || !targetRects.every((target) => svg.includes(target))
        || !svg.includes('data-scene-id="three-count-v2"')
        || !svg.includes('fill="#2563EB" fill-opacity="0.08" stroke="#2563EB" stroke-width="3.5"')) {
      errors.push(`${id}: three must contain exactly three allowlisted groups and whole-apple outlines with no extra vector objects`);
    }
    for (const [className, delay] of [['ew-apple-left', 0], ['ew-apple-center', 400], ['ew-apple-right', 800]]) {
      if (!style.includes(`.ew-svg-scene.is-playing .${className}`)
          || !style.includes(`animation: ew-three-highlight 400ms ease-out ${delay}ms 1 both;`)) {
        errors.push(`${id}: apple highlight sequence has an invalid duration or left-to-right delay`);
      }
    }
    if (!style.includes('from { opacity: 0; transform: scale(0.98); }')
        || !style.includes('to { opacity: 1; transform: scale(1); }')) errors.push(`${id}: apple contours must fade in gently and finish at full size`);
  }
  return errors;
}

export function validateAnimationCandidateBundle(root = repoRoot) {
  const errors = [];
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const indexSchema = readJson(root, `${candidateRoot}/candidate-index.schema.json`, 'candidate index schema', errors);
  const manifestSchema = readJson(root, `${candidateRoot}/candidate-manifest.schema.json`, 'candidate manifest schema', errors);
  const productionAnimationSchema = readJson(root, 'data/content/animations-v1.schema.json', 'production animation manifest schema', errors);
  const productionAnimationManifest = readJson(root, 'data/content/animations-v1.json', 'production animation manifest', errors);
  const indexValidator = indexSchema ? ajv.compile(indexSchema) : null;
  const manifestValidator = manifestSchema ? ajv.compile(manifestSchema) : null;
  const productionAnimationValidator = productionAnimationSchema ? ajv.compile(productionAnimationSchema) : null;
  const index = readJson(root, `${candidateRoot}/candidate-index.json`, 'candidate index', errors);
  const productionManifestBytes = readSafe(root, 'data/content/assets-v1.json', 'production static manifest', errors);
  const productionManifest = productionManifestBytes ? JSON.parse(productionManifestBytes.toString('utf8')) : null;
  const configBytes = readSafe(root, 'assets/animation-pilot/v2/scene-config.json', 'v2 scene config', errors);
  const config = configBytes ? JSON.parse(configBytes.toString('utf8')) : null;
  const rendererBytes = readSafe(root, 'assets/animation-pilot/v2/preview/scenes.js', 'v2 scene renderer', errors);
  if (!index || !productionManifest || !config || !indexValidator || !manifestValidator || !productionAnimationManifest || !productionAnimationValidator) return errors;

  if (!indexValidator(index)) errors.push(...indexValidator.errors.map((error) => `candidate index ${error.instancePath || '/'}: ${error.message}`));
  if (!productionAnimationValidator(productionAnimationManifest)) errors.push(...productionAnimationValidator.errors.map((error) => `production animation manifest ${error.instancePath || '/'}: ${error.message}`));
  if (productionAnimationManifest.staticManifestSha256 !== index.baselineStaticManifestSha256) errors.push('animation manifest does not bind the unchanged static manifest baseline');
  if (JSON.stringify(productionAnimationManifest.entries.map((entry) => entry.candidateId)) !== JSON.stringify(expectedIds)) errors.push('production animation manifest must contain exactly ew-0040 and ew-0133, in that order');
  if (sha256(productionManifestBytes) !== index.baselineStaticManifestSha256) errors.push('production static manifest SHA differs from the candidate baseline');
  const approved = new Map(productionManifest.assets.filter((asset) => asset.status === 'approved').map((asset) => [asset.id, asset]));
  const approvedCount = productionManifest.assets.filter((asset) => asset.status === 'approved').length;
  const plannedCount = productionManifest.assets.filter((asset) => asset.status === 'planned').length;
  if (approvedCount !== index.approvedStaticCount || plannedCount !== index.plannedCount || approvedCount !== 56 || plannedCount !== 94) {
    errors.push('static manifest counts differ from the approved 56 / planned 94 baseline');
  }
  if (JSON.stringify(index.entries.map((entry) => entry.candidateId)) !== JSON.stringify(expectedIds)) errors.push('candidate index must contain exactly ew-0040 and ew-0133, in that order');
  const configById = new Map(config.scenes.map((scene) => [scene.id, scene]));
  const configSha = sha256(configBytes);
  const rendererSha = rendererBytes ? sha256(rendererBytes) : null;

  for (const id of expectedIds) {
    const expected = expectedById[id];
    const indexEntry = index.entries.find((entry) => entry.candidateId === id);
    if (!indexEntry) continue;
    if (indexEntry.lemma !== expected.lemma || indexEntry.meaningRu !== expected.meaningRu
        || indexEntry.sceneId !== expected.sceneId || indexEntry.sceneRevision !== expected.revision) {
      errors.push(`${id}: candidate index meaning or scene binding differs from the allowlist`);
    }
    const manifestPath = `${candidateRoot}/${expected.sceneDir}/manifest.json`;
    const provenancePath = `${candidateRoot}/${expected.sceneDir}/provenance.json`;
    const svgPath = `${candidateRoot}/${expected.sceneDir}/${expected.candidateName}`;
    if (indexEntry.manifestPath !== manifestPath || indexEntry.provenancePath !== provenancePath
        || indexEntry.candidatePath !== svgPath || indexEntry.posterPath !== expected.posterPath) {
      errors.push(`${id}: source candidate paths differ from the fixed allowlist`);
      continue;
    }
    const manifestBytes = readSafe(root, manifestPath, `${id} manifest`, errors);
    const provenanceBytes = readSafe(root, provenancePath, `${id} provenance`, errors);
    const svgBytes = readSafe(root, svgPath, `${id} SVG`, errors);
    const posterBytes = readSafe(root, expected.posterPath, `${id} approved poster`, errors);
    const artworkBytes = readSafe(root, expected.artworkPath, `${id} source artwork`, errors);
    if (!manifestBytes || !provenanceBytes || !svgBytes || !posterBytes || !artworkBytes) continue;
    const manifest = readJson(root, manifestPath, `${id} manifest`, errors);
    const provenance = readJson(root, provenancePath, `${id} provenance`, errors);
    if (!manifest || !provenance) continue;
    if (!manifestValidator(manifest)) errors.push(...manifestValidator.errors.map((error) => `${id} manifest ${error.instancePath || '/'}: ${error.message}`));
    if (manifest.status !== 'approved-and-imported' || manifest.approval?.independentReview !== 'accepted'
        || manifest.approval?.ownerApprovalForExactCandidateSha256 !== 'accepted'
        || manifest.approval?.productionImport !== 'imported-after-owner-approval') errors.push(`${id}: candidate approval or import state is incomplete`);
    const candidateSha = sha256(svgBytes);
    const manifestSha = sha256(manifestBytes);
    const provenanceSha = sha256(provenanceBytes);
    if (indexEntry.manifestSha256 !== manifestSha || indexEntry.provenanceSha256 !== provenanceSha
        || indexEntry.candidateSha256 !== candidateSha || indexEntry.posterSha256 !== expected.posterSha256) {
      errors.push(`${id}: candidate index SHA binding mismatch`);
    }
    if (manifest.candidateId !== id || manifest.lemma !== expected.lemma || manifest.meaningRu !== expected.meaningRu
        || manifest.scene.id !== expected.sceneId || manifest.scene.revision !== expected.revision
        || manifest.scene.configSha256 !== configSha || manifest.scene.rendererSha256 !== rendererSha
        || manifest.scene.sourceArtworkPath !== expected.artworkPath || manifest.scene.sourceArtworkSha256 !== expected.artworkSha256) {
      errors.push(`${id}: manifest scene or source provenance differs from the allowlisted v2 scene`);
    }
    const sceneConfig = configById.get(id);
    if (!sceneConfig || sceneConfig.sceneId !== expected.sceneId || sceneConfig.revision !== expected.revision
        || sceneConfig.sourceArtworkPath !== expected.artworkPath
        || JSON.stringify(sceneConfig.frameDurationsMs) !== JSON.stringify(expected.frameDurationsMs)
        || sceneConfig.transitionDurationMs !== expected.transitionDurationMs || sceneConfig.terminalHoldMs !== expected.terminalHoldMs
        || sceneConfig.loopCount !== 1) errors.push(`${id}: canonical scene timing or identity differs from the reviewed v2 config`);
    if (JSON.stringify(manifest.timeline.frameDurationsMs) !== JSON.stringify(expected.frameDurationsMs)
        || manifest.timeline.transitionDurationMs !== expected.transitionDurationMs
        || manifest.timeline.terminalHoldMs !== expected.terminalHoldMs || manifest.timeline.loopCount !== 1) {
      errors.push(`${id}: candidate manifest timing differs from its canonical v2 scene`);
    }
    const approvedAsset = approved.get(id);
    if (!approvedAsset || approvedAsset.status !== 'approved' || approvedAsset.path !== expected.posterPath.replace(/^app\/public\//, '')
        || approvedAsset.sha256 !== expected.posterSha256 || approvedAsset.width !== 512 || approvedAsset.height !== 512
        || manifest.poster.path !== expected.posterPath || manifest.poster.sha256 !== expected.posterSha256
        || manifest.poster.bytes !== posterBytes.length || posterBytes.length !== expected.posterBytes
        || sha256(posterBytes) !== expected.posterSha256) errors.push(`${id}: approved poster path, bytes, or SHA binding mismatch`);
    if (sha256(artworkBytes) !== expected.artworkSha256) errors.push(`${id}: source artwork SHA binding mismatch`);
    if (manifest.candidate.path !== svgPath || manifest.candidate.sha256 !== candidateSha || manifest.candidate.bytes !== svgBytes.length
        || manifest.candidate.format !== 'image/svg+xml' || manifest.candidate.width !== 512 || manifest.candidate.height !== 512
        || manifest.provenancePath !== provenancePath || manifest.provenanceSha256 !== provenanceSha) errors.push(`${id}: manifest candidate or provenance binding mismatch`);
    if (provenance.candidateId !== id || provenance.candidatePath !== svgPath || provenance.candidateSha256 !== candidateSha
        || provenance.sourcePoster?.path !== expected.posterPath || provenance.sourcePoster?.sha256 !== expected.posterSha256
        || provenance.sourceArtwork?.path !== expected.artworkPath || provenance.sourceArtwork?.sha256 !== expected.artworkSha256
        || provenance.sceneConfiguration?.path !== 'assets/animation-pilot/v2/scene-config.json'
        || provenance.sceneConfiguration?.sha256 !== configSha || provenance.sceneConfiguration?.sceneId !== expected.sceneId
        || provenance.sceneConfiguration?.revision !== expected.revision
        || provenance.sceneRenderer?.path !== 'assets/animation-pilot/v2/preview/scenes.js'
        || provenance.sceneRenderer?.sha256 !== rendererSha) errors.push(`${id}: provenance does not resolve to the exact candidate and sources`);
    const svgText = svgBytes.toString('utf8');
    const importedBytes = readSafe(root, expected.productionPath, id + ' production SVG copy', errors);
    if (!importedBytes || !importedBytes.equals(svgBytes) || sha256(importedBytes) !== candidateSha) errors.push(id + ': production SVG copy must be byte-identical to the approved candidate SHA');
    const productionEntry = productionAnimationManifest.entries.find((entry) => entry.candidateId === id);
    const expectedAnimationPath = expected.productionPath.split('app/public/')[1];
    const expectedPosterPath = expected.posterPath.split('app/public/')[1];
    if (!productionEntry || productionEntry.status !== 'approved' || productionEntry.scene?.id !== expected.sceneId
        || productionEntry.animation?.path !== expectedAnimationPath || productionEntry.animation?.sha256 !== candidateSha
        || productionEntry.animation?.bytes !== svgBytes.length || productionEntry.poster?.path !== expectedPosterPath
        || productionEntry.poster?.sha256 !== expected.posterSha256 || productionEntry.review?.result !== 'ACCEPT'
        || productionEntry.ownerApproval?.candidateSha256 !== candidateSha) errors.push(id + ': production animation entry is not bound to the reviewed candidate and poster');
    errors.push(...validateMarkupAllowlist(svgText, id));
    const hashListPath = `${candidateRoot}/${expected.sceneDir}/SHA256SUMS`;
    const hashList = readSafe(root, hashListPath, `${id} checksum list`, errors)?.toString('utf8');
    const actualChecksumLines = hashList?.trim().split('\n').sort() ?? [];
    const expectedChecksumLines = [
      `${candidateSha}  ${expected.candidateName}`,
      `${manifestSha}  manifest.json`,
      `${provenanceSha}  provenance.json`,
    ].sort();
    if (JSON.stringify(actualChecksumLines) !== JSON.stringify(expectedChecksumLines)) errors.push(`${id}: SHA256SUMS does not match the candidate, manifest, and provenance files`);
  }
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const errors = validateAnimationCandidateBundle();
  if (errors.length) {
    console.error(`Animation candidate validation failed (${errors.length} errors):\n${errors.map((error) => `- ${error}`).join('\n')}`);
    process.exitCode = 1;
  } else {
    console.log('Animation candidate/import validation passed: 2 allowlisted SVG overlays, exact approved posters, provenance, separate production manifest, byte-identical imports, and SHA-256 bindings.');
  }
}
