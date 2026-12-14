import { chromium } from 'playwright';

// Chromium is pinned through Playwright and installed in CI. Its WebP decoder
// verifies compressed pixel streams that RIFF/header parsing cannot validate.
export async function decodeWebpBuffers(records) {
  if (records.length === 0) return new Map();
  const browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });
  try {
    const page = await browser.newPage();
    const encodedRecords = records.map(({ id, bytes }) => ({ id, base64: bytes.toString('base64') }));
    const results = await page.evaluate(async (items) => {
      const decoded = [];
      for (const item of items) {
        try {
          const binary = atob(item.base64);
          const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
          const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }));
          const canvas = document.createElement('canvas');
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          const context = canvas.getContext('2d', { willReadFrequently: true });
          context.drawImage(bitmap, 0, 0);
          context.getImageData(0, 0, 1, 1);
          decoded.push({ id: item.id, width: bitmap.width, height: bitmap.height });
          bitmap.close();
        } catch (error) {
          decoded.push({ id: item.id, error: error instanceof Error ? error.message : String(error) });
        }
      }
      return decoded;
    }, encodedRecords);
    return new Map(results.map((result) => [result.id, result]));
  } finally {
    await browser.close();
  }
}
