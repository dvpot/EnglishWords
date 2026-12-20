import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const qaDir = dirname(fileURLToPath(import.meta.url));
const batchDir = resolve(qaDir, '..');
const candidates = [
  {
    id: 'ew-0102', lemma: 'small', outputId: 'exec-dcdd6523-9218-45c4-a640-8da40692fe31.png',
    sourcePath: 'assets/batches/B10/v1/source/ew-0102.png', mode: 'generate',
    referenceIds: ['ew-0101', 'ew-0011', 'ew-0036'],
    prompt: `Use case: illustration-story
Asset type: original square source illustration for the EnglishWords vocabulary card ew-0102, “small”.
Input images: Image 1 is the already approved ew-0101 “big” illustration and is the exact semantic and scale-pair reference: preserve its same red spherical ball model, outline, highlights, pale background, and restrained shadow. Images 2 and 3 are approved Visual Style v1 references only; match their semi-flat editorial rendering, rounded forms, restrained #344054 outlines, gentle upper-left light, and clean pale neutral background; do not copy their subjects.
Primary request: Create the complementary “small” card: a small red sphere of exactly the same model as Image 1 is the featured foreground object, clearly visible beside one much larger sphere of the same model used only for size comparison. Make the small sphere the focal subject by placing it centrally in the foreground and keeping the large comparison sphere secondary and behind it. The contrast must read without words at 160 CSS px.
Scene/backdrop: flat solid #F7F8FA background, subtle soft ground shadows only.
Subject: exactly two red spherical balls, one small foreground focal ball and one substantially larger comparison ball.
Style/medium: approved Visual Style v1, semi-flat editorial illustration, smooth rounded forms, restrained dark-slate outline #344054, subtle upper-left highlights/shading, clean and friendly for a broad audience.
Composition/framing: square 1024x1024 source, centered group, main small ball clear and prominent, both balls fully inside the central 70–80%, 10–15% safe margins.
Constraints: no text, letters, labels, symbols, logos, watermark, frame, extra objects, texture, collage, photorealism, or changes to the approved reference itself. Output one separate original image only.`,
    history: [{ revision: 1, outputId: 'exec-dcdd6523-9218-45c4-a640-8da40692fe31.png', sourcePath: 'assets/batches/B10/v1/source/ew-0102.png', selected: true }],
  },
  {
    id: 'ew-0103', lemma: 'long', outputId: 'exec-f1827965-9576-4164-bda8-be170a7d3ac2.png',
    sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0103-v2.png', mode: 'edit',
    referenceIds: ['ew-0011', 'ew-0036'],
    prompt: `Use case: precise-object-edit
Asset type: selected square source illustration revision for EnglishWords card ew-0103, “long”.
Input image: Image 1 is the selected long pencil candidate. Keep its exact pencil design and rendering.
Primary request: Recompose only by zooming out and centering the complete existing pencil scene. Uniformly reduce the entire pencil and its shadow so the pencil spans about 76–80% of the square diagonal and has at least 11% pale neutral safe margin on every side. Preserve the exact same long yellow pencil, pink eraser, sharpened graphite tip, proportions, angle, colors, outlines, highlights, shading, and shadow. Do not shorten or redesign the pencil.
Style/medium: approved Visual Style v1, semi-flat editorial illustration, restrained #344054 outline, pale #F7F8FA background.
Constraints: change composition scale only; no objects, text, labels, symbols, frame, collage, photorealism, or watermark. Output one square image.`,
    history: [
      { revision: 1, outputId: 'exec-7e937260-ef56-4118-a966-37664fa9f6f1.png', sourcePath: 'assets/batches/B10/v1/source/ew-0103.png', selected: false },
      { revision: 2, outputId: 'exec-f1827965-9576-4164-bda8-be170a7d3ac2.png', sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0103-v2.png', selected: true },
    ],
  },
  {
    id: 'ew-0104', lemma: 'short', outputId: 'exec-a90c2b8b-9981-479d-884a-8a1c0185e6f8.png',
    sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0104-v2.png', mode: 'edit',
    referenceIds: ['ew-0103', 'ew-0011', 'ew-0036'],
    prompt: `Use case: precise-object-edit
Asset type: original square source illustration for EnglishWords card ew-0104, “short”, matched to ew-0103 “long”.
Input image: Image 1 is the revised long-pencilled counterpart. Use its exact pencil design, view, angle, palette, line weight, lighting, and background.
Primary request: Create the short counterpart by changing only pencil length: show the same yellow pencil with the same pink eraser and graphite tip, but make the total pencil about 55% as long as the pencil in Image 1. Keep the same thickness and diagonal angle; center the complete shortened pencil in the same square scene with clear pale margins. The difference in length must be unmistakable when the cards are viewed side by side at 160 CSS px.
Scene/backdrop: same flat pale neutral background and subtle shadow as Image 1.
Constraints: keep all other details unchanged; no ruler, comparison object, text, marks, logos, frame, collage, photorealism, or watermark. Output one square image.`,
    history: [
      { revision: 1, outputId: 'exec-7e15030d-7dd2-4d71-a46a-54da32fb4092.png', sourcePath: 'assets/batches/B10/v1/source/ew-0104.png', selected: false },
      { revision: 2, outputId: 'exec-a90c2b8b-9981-479d-884a-8a1c0185e6f8.png', sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0104-v2.png', selected: true },
    ],
  },
  {
    id: 'ew-0105', lemma: 'new', outputId: 'exec-6a63cc2f-50d2-4023-be42-0ff00334f448.png',
    sourcePath: 'assets/batches/B10/v1/source/ew-0105.png', mode: 'generate',
    referenceIds: ['ew-0011', 'ew-0036'],
    prompt: `Use case: illustration-story
Asset type: original square source illustration for EnglishWords vocabulary card ew-0105, “new”.
Input images: Images 1 and 2 are approved Visual Style v1 references (house and cup); match only their semi-flat editorial rendering, rounded forms, restrained #344054 outline, muted natural colors, gentle upper-left light, subtle shading, and pale neutral background. Do not copy their subjects.
Primary request: One pristine new hardback book, closed and unmarked, with clean crisp cover edges and fresh pages. Use a simple solid muted teal-green cover with no title, writing, symbols, or labels. Center one book, alone.
Scene/backdrop: flat pale neutral #F7F8FA background with a subtle ground shadow only.
Style/medium: approved Visual Style v1, friendly for a broad audience, clean semi-flat editorial illustration, smooth rounded forms, restrained dark-slate #344054 outlines, soft upper-left shading.
Composition/framing: square 1024x1024 source, one centered main object filling about 65–75% of the frame, 10–15% safe margins, clearly readable at 160 CSS px.
Constraints: one object and one separate image only; no comparison object unless explicitly specified, no text, letters, labels, symbols, logos, watermark, frame, collage, extra props, decorative noise, or photorealism.`,
    history: [{ revision: 1, outputId: 'exec-6a63cc2f-50d2-4023-be42-0ff00334f448.png', sourcePath: 'assets/batches/B10/v1/source/ew-0105.png', selected: true }],
  },
  {
    id: 'ew-0106', lemma: 'old', outputId: 'exec-b398a8c4-5769-4d22-ae0f-0747de8a3b03.png',
    sourcePath: 'assets/batches/B10/v1/source/ew-0106.png', mode: 'edit',
    referenceIds: ['ew-0105', 'ew-0011', 'ew-0036'],
    prompt: `Use case: precise-object-edit
Asset type: original square source illustration for EnglishWords vocabulary card ew-0106, “old”, a matched pair counterpart.
Input images: Image 1 is the approved/selected B10 counterpart ew-0105; preserve its Visual Style v1 rendering, composition, palette, and line weight, changing only the requested property.
Primary request: Change only the book's age: make this same hardback book gently and visibly old, with mildly faded muted green cover color, softly rounded worn cover corners, slightly softened edges, and subtly yellowed page edges. Keep it clean, intact, and usable; do not make it dirty, torn, broken, moldy, or heavily damaged. Preserve the exact same book shape, view, placement, scale, line weight, lighting, shadow, and pale background. No text, title, symbols, or labels.
Style/medium: approved Visual Style v1, clean semi-flat editorial illustration, smooth rounded forms, restrained #344054 outlines, subtle upper-left lighting and soft shadow, pale #F7F8FA background.
Composition/framing: square image, centered subject, full silhouette visible, 10–15% safe margins, readable at 160 CSS px.
Constraints: keep all unmentioned visual details unchanged; no text, letters, labels, symbols, logos, watermark, frame, collage, photorealism, extra objects, or unrelated decoration. Output one separate original image.`,
    history: [{ revision: 1, outputId: 'exec-b398a8c4-5769-4d22-ae0f-0747de8a3b03.png', sourcePath: 'assets/batches/B10/v1/source/ew-0106.png', selected: true }],
  },
  {
    id: 'ew-0107', lemma: 'good', outputId: 'exec-0cf15ade-4d10-468a-bee5-a2bc21a7c3f4.png',
    sourcePath: 'assets/batches/B10/v1/source/ew-0107.png', mode: 'generate',
    referenceIds: ['ew-0011', 'ew-0036'],
    prompt: `Use case: illustration-story
Asset type: original square source illustration for EnglishWords vocabulary card ew-0107, “good”.
Input images: Images 1 and 2 are approved Visual Style v1 references (house and cup); match only their semi-flat editorial rendering, rounded forms, restrained #344054 outline, muted natural colors, gentle upper-left light, subtle shading, and pale neutral background. Do not copy their subjects.
Primary request: One healthy, ripe, appealing red apple with a fresh green leaf, intact skin, and natural highlights. Center the apple alone; convey good quality through healthy ripeness, not through a person or a symbol.
Scene/backdrop: flat pale neutral #F7F8FA background with a subtle ground shadow only.
Style/medium: approved Visual Style v1, friendly for a broad audience, clean semi-flat editorial illustration, smooth rounded forms, restrained dark-slate #344054 outlines, soft upper-left shading.
Composition/framing: square 1024x1024 source, one centered main object filling about 65–75% of the frame, 10–15% safe margins, clearly readable at 160 CSS px.
Constraints: one object and one separate image only; no comparison object unless explicitly specified, no text, letters, labels, symbols, logos, watermark, frame, collage, extra props, decorative noise, or photorealism.`,
    history: [{ revision: 1, outputId: 'exec-0cf15ade-4d10-468a-bee5-a2bc21a7c3f4.png', sourcePath: 'assets/batches/B10/v1/source/ew-0107.png', selected: true }],
  },
  {
    id: 'ew-0108', lemma: 'bad', outputId: 'exec-c554c466-56ce-43cd-b2b0-24ab163d8cb8.png',
    sourcePath: 'assets/batches/B10/v1/source/ew-0108.png', mode: 'edit',
    referenceIds: ['ew-0107', 'ew-0011', 'ew-0036'],
    prompt: `Use case: precise-object-edit
Asset type: original square source illustration for EnglishWords vocabulary card ew-0108, “bad”, a matched pair counterpart.
Input images: Image 1 is the approved/selected B10 counterpart ew-0107; preserve its Visual Style v1 rendering, composition, palette, and line weight, changing only the requested property.
Primary request: Change only the apple's quality: keep this exact same red apple, leaf, view, shape, size, placement, outlines, lighting, and background, but make it visibly spoiled with one clear but moderate brown soft rotten patch and a slightly wilted leaf. The spoiled state must read at 160 CSS px, yet remain friendly and not frightening or photorealistic. Do not make it merely dirty or broken. No extra object or symbol.
Style/medium: approved Visual Style v1, clean semi-flat editorial illustration, smooth rounded forms, restrained #344054 outlines, subtle upper-left lighting and soft shadow, pale #F7F8FA background.
Composition/framing: square image, centered subject, full silhouette visible, 10–15% safe margins, readable at 160 CSS px.
Constraints: keep all unmentioned visual details unchanged; no text, letters, labels, symbols, logos, watermark, frame, collage, photorealism, extra objects, or unrelated decoration. Output one separate original image.`,
    history: [{ revision: 1, outputId: 'exec-c554c466-56ce-43cd-b2b0-24ab163d8cb8.png', sourcePath: 'assets/batches/B10/v1/source/ew-0108.png', selected: true }],
  },
  {
    id: 'ew-0109', lemma: 'hot', outputId: 'exec-5b45134e-f518-41ac-a78c-75d72faf84cd.png',
    sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0109-v2.png', mode: 'edit',
    referenceIds: ['ew-0011', 'ew-0036'],
    prompt: `Use case: precise-object-edit
Asset type: selected composition revision for EnglishWords vocabulary card ew-0109, “hot”.
Input image: Image 1 is the selected B10 candidate. Recompose only by uniformly rescaling the complete illustration around its center.
Primary request: Uniformly scale down and center the entire existing hot-tea composition, including the steam and its soft shadow, to about 88% of its current size. Preserve the exact terracotta cup, amber tea, handle, three thin steam curls, shape, angle, colors, line weight and lighting. Ensure the highest steam curl and cup have at least 11% clear pale background margin. Do not remove steam or alter the concept.
Style/medium: preserve approved Visual Style v1, semi-flat editorial rendering, restrained #344054 outlines, subtle shading, flat pale #F7F8FA background.
Composition/framing: square image, all objects fully visible, minimum 11% safe margins, subject remains readable at 160 CSS px.
Constraints: change only scene scale and centering; do not change object design, count, meaning, details, color, or relative arrangement. No text, logos, watermark, frame, collage, or new objects. Output one square image.`,
    history: [
      { revision: 1, outputId: 'exec-a5a66db9-7fc7-402a-9812-0f2336c41c9d.png', sourcePath: 'assets/batches/B10/v1/source/ew-0109.png', selected: false },
      { revision: 2, outputId: 'exec-5b45134e-f518-41ac-a78c-75d72faf84cd.png', sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0109-v2.png', selected: true },
    ],
  },
  {
    id: 'ew-0110', lemma: 'cold', outputId: 'exec-bd22c596-8a91-4052-9b18-8838fd1fe1b2.png',
    sourcePath: 'assets/batches/B10/v1/source/ew-0110.png', mode: 'edit',
    referenceIds: ['ew-0109', 'ew-0011', 'ew-0036'],
    prompt: `Use case: precise-object-edit
Asset type: original square source illustration for EnglishWords vocabulary card ew-0110, “cold”, a matched pair counterpart.
Input images: Image 1 is the approved/selected B10 counterpart ew-0109; preserve its Visual Style v1 rendering, composition, palette, and line weight, changing only the requested property.
Primary request: Replace only the hot tea cup scene with the exact brief for “cold”: one clear transparent tumbler glass filled with cold water and three large simple ice cubes visible in the water. Match the reference's overall centered scale, gentle three-quarter view, line weight, highlights, lighting, subtle shadow, and pale background. Remove the tea, ceramic cup, handle, and all steam completely. The glass must read clearly as transparent and cold without frost, snow, blue arrows, or text.
Style/medium: approved Visual Style v1, clean semi-flat editorial illustration, smooth rounded forms, restrained #344054 outlines, subtle upper-left lighting and soft shadow, pale #F7F8FA background.
Composition/framing: square image, centered subject, full silhouette visible, 10–15% safe margins, readable at 160 CSS px.
Constraints: keep all unmentioned visual details unchanged; no text, letters, labels, symbols, logos, watermark, frame, collage, photorealism, extra objects, or unrelated decoration. Output one separate original image.`,
    history: [{ revision: 1, outputId: 'exec-bd22c596-8a91-4052-9b18-8838fd1fe1b2.png', sourcePath: 'assets/batches/B10/v1/source/ew-0110.png', selected: true }],
  },
  {
    id: 'ew-0111', lemma: 'happy', outputId: 'exec-ed0b28d0-34b7-40d9-96c0-601f396422a1.png',
    sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0111-v2.png', mode: 'edit',
    referenceIds: ['ew-0011', 'ew-0036'],
    prompt: `Use case: precise-object-edit
Asset type: selected composition revision for EnglishWords vocabulary card ew-0111, “happy”.
Input image: Image 1 is the selected B10 candidate.
Primary request: Uniformly scale down and center the complete existing adult portrait, including hair, shoulders, and soft shadow, to about 94% of its current size. Preserve the same happy expression, character design, skin tone, hair, clothes, crop, line work, colors, and lighting; only add a little more pale background around the portrait. Ensure at least 10% safe margin at top and bottom.
Style/medium: preserve approved Visual Style v1, semi-flat editorial illustration, restrained #344054 outline, subtle shading, flat pale #F7F8FA background.
Composition/framing: square image, all important details fully visible, required safe margins, subject readable at 160 CSS px.
Constraints: change only overall scale and centering; preserve all object details and semantic content. No text, logos, watermark, frame, collage, photorealism, or new objects. Output one square image.`,
    history: [
      { revision: 1, outputId: 'exec-9a1b79c6-1bfd-4442-993f-f3e96025ea8f.png', sourcePath: 'assets/batches/B10/v1/source/ew-0111.png', selected: false },
      { revision: 2, outputId: 'exec-ed0b28d0-34b7-40d9-96c0-601f396422a1.png', sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0111-v2.png', selected: true },
    ],
  },
  {
    id: 'ew-0112', lemma: 'sad', outputId: 'exec-c264f495-6998-4530-82fb-83b624b4abe1.png',
    sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0112-v3.png', mode: 'edit',
    referenceIds: ['ew-0111', 'ew-0011', 'ew-0036'],
    prompt: `Use case: precise-object-edit
Asset type: matched counterpart source illustration for EnglishWords vocabulary card ew-0112, “sad”.
Input image: Image 1 is the selected ew-0111 “happy” illustration and the exact character/crop reference.
Primary request: Change only this exact adult character's facial expression to clearly sad: angle the inner eyebrows upward toward the center, make a small downward-curved mouth, and let the eyes look gently downcast. Preserve the same face, hair silhouette and part, skin tone, clothing, shoulders, crop, scale, lighting, outline, and background pixel-for-pixel in spirit; this must unmistakably be the same person. Keep sadness restrained, readable at 160 CSS px, and free of tears or distress.
Style/medium: preserve approved Visual Style v1 semi-flat editorial rendering, restrained #344054 outlines, pale #F7F8FA background.
Composition/framing: match Image 1 exactly; retain its centered shoulders-up portrait and safe margins.
Constraints: change expression only; no text, symbols, additional objects, watermark, frame, collage, or photorealism. Output one square image.`,
    history: [
      { revision: 1, outputId: 'exec-74fd94ce-7469-4e4d-85af-a9998f550262.png', sourcePath: 'assets/batches/B10/v1/source/ew-0112.png', selected: false },
      { revision: 2, outputId: 'exec-c7648a89-eac1-4f2c-bccd-ecb9a430524e.png', sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0112-v2.png', selected: false },
      { revision: 3, outputId: 'exec-c264f495-6998-4530-82fb-83b624b4abe1.png', sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0112-v3.png', selected: true },
    ],
  },
  {
    id: 'ew-0113', lemma: 'clean', outputId: 'exec-7704349b-9433-4adc-a417-4f8471957c67.png',
    sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0113-v2.png', mode: 'edit',
    referenceIds: ['ew-0011', 'ew-0036'],
    prompt: `Use case: precise-object-edit
Asset type: selected composition revision for EnglishWords vocabulary card ew-0113, “clean”.
Input image: Image 1 is the selected B10 candidate. Recompose only by uniformly rescaling the complete illustration around its center.
Primary request: Uniformly scale down and center the entire existing clean-plate composition, including its soft shadow, to about 88% of its current size. Preserve the exact spotless white ceramic plate, three-quarter view, clear highlights, outline and lighting. Ensure at least 11% clear pale background margin at left and right; keep the plate large and unmistakably clean.
Style/medium: preserve approved Visual Style v1, semi-flat editorial rendering, restrained #344054 outlines, subtle shading, flat pale #F7F8FA background.
Composition/framing: square image, all objects fully visible, minimum 11% safe margins, subject remains readable at 160 CSS px.
Constraints: change only scene scale and centering; do not change object design, count, meaning, details, color, or relative arrangement. No text, logos, watermark, frame, collage, or new objects. Output one square image.`,
    history: [
      { revision: 1, outputId: 'exec-c61f4042-92c6-494d-aa66-75cc3762d2af.png', sourcePath: 'assets/batches/B10/v1/source/ew-0113.png', selected: false },
      { revision: 2, outputId: 'exec-7704349b-9433-4adc-a417-4f8471957c67.png', sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0113-v2.png', selected: true },
    ],
  },
  {
    id: 'ew-0114', lemma: 'dirty', outputId: 'exec-8a235708-510b-40bd-bd8e-f35a67c99701.png',
    sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0114-v3.png', mode: 'edit',
    referenceIds: ['ew-0113', 'ew-0011', 'ew-0036'],
    prompt: `Use case: precise-object-edit
Asset type: selected B10 source revision for EnglishWords vocabulary card ew-0114, “dirty”.
Input image: Image 1 is the selected dirty-plate candidate. Preserve its exact plate and composition.
Primary request: Make only the food residue a little more distinct at a 160 CSS px display. Keep the same white ceramic plate, view, size, position, reflections, background, shadow, and restrained Visual Style v1. Strengthen the two existing light-brown sauce smears modestly and make the three tiny food remnants slightly larger and more visible, while keeping them small and tidy. The dirty state should be unmistakable beside the clean plate without looking gross.
Constraints: no more than three small remnants and two or three light sauce marks, all on the plate; no mold, grease, bugs, large food portions, photorealistic texture, extra objects, text, symbols, watermark, or frame. Output one square image.`,
    history: [
      { revision: 1, outputId: 'exec-c7049bf6-6582-4b9b-ad05-a78bde1cad81.png', sourcePath: 'assets/batches/B10/v1/source/ew-0114.png', selected: false },
      { revision: 2, outputId: 'exec-aaf5e70e-b9d6-417d-9d86-b190ce8d4995.png', sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0114-v2.png', selected: false },
      { revision: 3, outputId: 'exec-8a235708-510b-40bd-bd8e-f35a67c99701.png', sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0114-v3.png', selected: true },
    ],
  },
  {
    id: 'ew-0115', lemma: 'easy', outputId: 'exec-591d74ca-3d2f-45a3-b967-d0566efba292.png',
    sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0115-v2.png', mode: 'edit',
    referenceIds: ['ew-0011', 'ew-0036'],
    prompt: `Use case: precise-object-edit
Asset type: selected composition revision for EnglishWords vocabulary card ew-0115, “easy”.
Input image: Image 1 is the selected B10 candidate.
Primary request: Uniformly scale down and center the entire simple jigsaw composition, including its separate matching piece and soft shadows, to about 88% of current size. Preserve exactly the four large puzzle pieces (three in the board and one separate), clear missing slot, tree-and-sky picture, colors, layout, line work, and light. Ensure at least 11% safe margins on every side.
Style/medium: preserve approved Visual Style v1, semi-flat editorial illustration, restrained #344054 outline, subtle shading, flat pale #F7F8FA background.
Composition/framing: square image, all important details fully visible, required safe margins, subject readable at 160 CSS px.
Constraints: change only overall scale and centering; preserve all object details and semantic content. No text, logos, watermark, frame, collage, photorealism, or new objects. Output one square image.`,
    history: [
      { revision: 1, outputId: 'exec-2f3581f6-d038-40af-9a63-661ad1d10974.png', sourcePath: 'assets/batches/B10/v1/source/ew-0115.png', selected: false },
      { revision: 2, outputId: 'exec-591d74ca-3d2f-45a3-b967-d0566efba292.png', sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0115-v2.png', selected: true },
    ],
  },
  {
    id: 'ew-0116', lemma: 'difficult', outputId: 'exec-b7595977-792a-489e-adc6-cd9c241f65cf.png',
    sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0116-v2.png', mode: 'edit',
    referenceIds: ['ew-0115', 'ew-0011', 'ew-0036'],
    prompt: `Use case: precise-object-edit
Asset type: selected composition revision for EnglishWords vocabulary card ew-0116, “difficult”.
Input image: Image 1 is the selected B10 candidate.
Primary request: Uniformly scale down and center the entire difficult jigsaw composition, including its separate matching piece and soft shadows, to about 88% of current size. Preserve exactly the more complex 12-piece 4-by-3 board, one clear missing slot, one matching piece beside it, tree-and-sky picture, colors, layout, line work, and light. Keep every small piece readable and ensure at least 11% safe margins on every side.
Style/medium: preserve approved Visual Style v1, semi-flat editorial illustration, restrained #344054 outline, subtle shading, flat pale #F7F8FA background.
Composition/framing: square image, all important details fully visible, required safe margins, subject readable at 160 CSS px.
Constraints: change only overall scale and centering; preserve all object details and semantic content. No text, logos, watermark, frame, collage, photorealism, or new objects. Output one square image.`,
    history: [
      { revision: 1, outputId: 'exec-875d3b3d-3971-4247-a559-c82afb5459ff.png', sourcePath: 'assets/batches/B10/v1/source/ew-0116.png', selected: false },
      { revision: 2, outputId: 'exec-b7595977-792a-489e-adc6-cd9c241f65cf.png', sourcePath: 'assets/batches/B10/v1/source/revisions/ew-0116-v2.png', selected: true },
    ],
  },
];

for (const candidate of candidates) {
  candidate.generator = 'Built-in image_gen.imagegen';
  candidate.generatorVersion = 'Version is not exposed by the tool response';
  candidate.promptSource = 'docs/content/B10_QUALITIES.md';
  candidate.provenance = {
    outputId: candidate.outputId,
    sourcePath: candidate.sourcePath,
    referenceIds: candidate.referenceIds,
    revisionHistory: candidate.history.filter(({ selected }) => selected),
  };
  delete candidate.history;
}

mkdirSync(batchDir, { recursive: true });
writeFileSync(resolve(batchDir, 'provenance-prompts.json'), `${JSON.stringify({
  schemaVersion: 1,
  batchId: 'B10',
  revision: 'v1',
  generatedOn: new Date().toISOString(),
  note: 'Prompts are retained for the selected source PNG. Revision history preserves each imagegen output ID and selected source path.',
  styleReferences: [
    { id: 'ew-0011', path: 'app/public/assets/vocabulary/ew-0011.webp', role: 'approved Visual Style v1 reference' },
    { id: 'ew-0036', path: 'app/public/assets/vocabulary/ew-0036.webp', role: 'approved Visual Style v1 reference' },
    { id: 'ew-0101', path: 'app/public/assets/vocabulary/ew-0101.webp', role: 'approved semantic and scale-pair reference for small' },
  ],
  candidates,
}, null, 2)}\n`);
