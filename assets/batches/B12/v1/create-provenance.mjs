import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const batchDir = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(batchDir, '../../../..');
const ids = [
  ['ew-0122', 'blue', '#2563EB', 'exec-6e1eb9b9-58e9-46f2-b1f5-8e90fb04e972.png'],
  ['ew-0123', 'green', '#249B50', 'exec-d7b11dd8-402b-4a4f-87b0-88dbda3147b8.png'],
  ['ew-0124', 'yellow', '#FACC15', 'exec-8d0609cd-e3be-45e8-a2b7-be85893dd305.png'],
  ['ew-0125', 'black', '#202124', 'exec-c9456f49-1639-4889-aafe-11cc01b58496.png'],
  ['ew-0126', 'white', '#FFFFFF', 'exec-3e5e9b62-4388-4f3d-9ee9-c5cbd7ab6bc3.png'],
  ['ew-0127', 'brown', '#795548', 'exec-a2559714-0b11-4108-8f98-bd381ad265a8.png'],
  ['ew-0128', 'pink', '#EC77AE', 'exec-d9d42f3f-9e23-4660-9b0e-e09ec2d77154.png'],
  ['ew-0129', 'orange', '#F28C28', 'exec-2ea5db40-0ced-40a3-8c9a-a9f3a39cb249.png'],
  ['ew-0130', 'purple', '#8446B8', 'exec-ffebdcba-852f-44ad-8d2d-5db63a7bb656.png'],
];

const special = {
  green: 'keep the sphere clearly green, not teal or olive.',
  yellow: 'keep the sphere clearly yellow, not pale cream.',
  black: 'keep the sphere near #202124 without a brown cast; preserve a crisp silhouette against the pale background.',
  white: 'keep the sphere surface bright white near #FFFFFF, not gray; retain a clearly visible dark outline and only the reference’s subtle modeling.',
  brown: 'keep the sphere distinctly warm brown, clearly separate from near-black.',
  pink: 'keep the sphere clearly pink, not red or peach.',
  orange: 'keep the sphere orange, clearly separate from yellow.',
  purple: 'keep the sphere distinctly violet-purple, not blue.',
};

const catalog = JSON.parse(readFileSync(resolve(rootDir, 'data/content/starter-v1.json'), 'utf8')).entries;
const refPath = 'app/public/assets/vocabulary/ew-0121.webp';
const refBytes = readFileSync(resolve(rootDir, refPath));
const refSha256 = createHash('sha256').update(refBytes).digest('hex');
if (refSha256 !== '4fa1fde9b887bad2073ca198055ea9f8996539de7f814c518da0f4ab08695d38') {
  throw new Error('Approved ew-0121 red SHA-256 changed; stop before preparing B12.');
}

const entries = ids.map(([id, lemma, targetHue, outputId]) => {
  const entry = catalog.find((candidate) => candidate.id === id);
  if (!entry || entry.lemma !== lemma || entry.meaning.ru === undefined) throw new Error(`${id}: catalog identity mismatch`);
  const prompt = id === 'ew-0122'
    ? `Use case: precise-object-edit.\nAsset type: original educational vocabulary flashcard illustration for the color adjective “blue”.\nInput image: Image 1 is the approved, immutable ew-0121 red color-series reference.\nPrimary request: Create the matched blue version for ew-0122. Change only the sphere’s main color to a clear, vivid, unmistakably blue target hue near #2563EB. Preserve the exact same single perfectly round sphere, its scale and centered position, camera angle, outline color and thickness, upper-left highlight shape and position, restrained shading, soft ground shadow, and pale neutral background #F7F8FA. Keep the blue sphere immediately recognizable at 160 CSS pixels and clearly distinct from the approved red reference.\nConstraints: retain the original image’s Visual Style v1 semi-flat editorial forms, dark-slate #344054 outline, soft upper-left light, compact shadow, safe margins, and exact composition. Output one square 1024×1024 sRGB PNG.\nAvoid: any change except sphere hue; purple or cyan cast; hue gradients that obscure the main blue color; new objects, text, letters, labels, logos, watermark, frame, collage, photorealism, glossy 3D, or background changes.`
    : `Use case: precise-object-edit.\nAsset type: original educational vocabulary flashcard illustration for the color adjective “${lemma}”.\nInput image: Image 1 is the approved, immutable ew-0121 red color-series reference.\nPrimary request: Create the matched ${lemma} version for ${id}. Change only the sphere’s main color to a clear, unmistakable ${lemma} target hue near ${targetHue}. Preserve the exact same single perfectly round sphere, its scale and centered position, camera angle, outline color and thickness, upper-left highlight shape and position, restrained shading, soft ground shadow, and pale neutral background #F7F8FA. Keep the target color immediately recognizable at 160 CSS pixels and clearly distinct from the approved red reference and adjacent color candidates.\nConstraints: retain the reference image’s Visual Style v1 semi-flat editorial forms, dark-slate #344054 outline, soft upper-left light, compact shadow, safe margins, and exact composition. Output one square sRGB PNG.\nSpecial color constraints: ${special[lemma]}\nAvoid: any change except sphere hue; hue gradients or casts that obscure the main ${lemma} color; new objects, text, letters, labels, logos, watermark, frame, collage, photorealism, glossy 3D, or background changes.`;
  return {
    id,
    lemma,
    targetHue,
    generationOutputId: outputId,
    sourcePath: `assets/batches/B12/v1/source/${id}.png`,
    mode: 'edit',
    inputImage: { role: 'immutable approved color-series reference', id: 'ew-0121', path: refPath, sha256: refSha256 },
    promptSource: 'assets/batches/B12/v1/create-provenance.mjs',
    finalPrompt: prompt,
    promptSha256: createHash('sha256').update(prompt).digest('hex'),
    expected: {
      meaningRu: entry.meaning.ru,
      exampleEn: entry.example.en,
      visualBrief: entry.visual.brief,
    },
  };
});

mkdirSync(batchDir, { recursive: true });
const output = {
  schemaVersion: 1,
  batchId: 'B12',
  revision: '1',
  generator: {
    tool: 'Built-in image_gen.imagegen',
    version: 'Version is not exposed by the tool response',
    model: null,
    mode: 'edit',
    generatedOn: '2026-12-19',
  },
  styleReferences: [{
    id: 'ew-0121',
    path: refPath,
    sha256: refSha256,
    role: 'approved, immutable B12 palette and composition reference',
  }],
  candidates: entries,
};
writeFileSync(resolve(batchDir, 'provenance-prompts.json'), `${JSON.stringify(output, null, 2)}\n`);
console.log(JSON.stringify({ candidates: entries.map(({ id, generationOutputId, promptSha256 }) => ({ id, generationOutputId, promptSha256 })), referenceSha256: refSha256 }, null, 2));
