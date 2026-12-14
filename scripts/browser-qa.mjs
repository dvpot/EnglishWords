import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const rootDir = fileURLToPath(new URL('../', import.meta.url));
const previewUrl = 'http://127.0.0.1:4173/';
const vite = resolve(rootDir, 'node_modules/vite/bin/vite.js');
const server = spawn(process.execPath, [vite, 'preview', '--outDir', '../dist-draft', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  cwd: rootDir,
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverOutput = '';
server.stdout.on('data', (data) => { serverOutput += data.toString(); });
server.stderr.on('data', (data) => { serverOutput += data.toString(); });

let browser;
try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (server.exitCode !== null) throw new Error(`Vite preview exited early: ${serverOutput}`);
    try {
      const response = await fetch(previewUrl);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      // The local preview is still starting.
    }
    await delay(250);
  }
  assert.ok(ready, `Vite preview did not start: ${serverOutput}`);

  browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  const imageRequests = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') pageErrors.push(message.text());
  });
  page.on('request', (request) => {
    if (request.url().includes('/assets/vocabulary/')) imageRequests.push(request.url());
  });
  await page.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({
    status: 200,
    contentType: 'text/javascript',
    body: 'window.__telegramApiMockLoaded = true;',
  }));
  await page.addInitScript(() => {
    window.__telegramReady = false;
    window.Telegram = {
      WebApp: {
        ready() { window.__telegramReady = true; },
        initDataUnsafe: { user: { first_name: 'QA learner' } },
      },
    };
    window.__speechCalls = [];
    class MockUtterance {
      constructor(text) { this.text = text; }
    }
    window.SpeechSynthesisUtterance = MockUtterance;
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => [{ lang: 'en-US' }, { lang: 'ru-RU' }],
        cancel() {},
        speak(utterance) { window.__speechCalls.push({ text: utterance.text, lang: utterance.lang }); },
      },
    });
  });

  await page.goto(previewUrl, { waitUntil: 'networkidle' });
  assert.equal(await page.locator('#username').textContent(), 'Привет, QA learner!');
  assert.equal(await page.evaluate(() => window.__telegramReady), true, 'Telegram ready mock should be called');
  assert.equal(await page.locator('#contentStatus').isVisible(), true, 'draft content status should be visible');
  assert.match(await page.locator('#exampleRu').textContent(), /[А-Яа-яЁё]/, 'Russian example should be rendered');
  assert.equal(await page.locator('#imageArea .image-placeholder').textContent(), 'Иллюстрация готовится');
  assert.equal(await page.locator('#imageArea img').count(), 0, 'planned artwork must use a placeholder');

  const firstLemma = await page.locator('#wordText').textContent();
  await page.locator('#wordField').click();
  assert.equal(await page.locator('#wordField').getAttribute('aria-expanded'), 'true');
  assert.ok((await page.locator('#wordText').getAttribute('class')).includes('visible'));
  assert.ok((await page.locator('#exampleEn').getAttribute('class')).includes('visible'));
  await page.locator('#speakEN_small').click();
  await page.locator('#speakRU_small').click();
  assert.deepEqual(await page.evaluate(() => window.__speechCalls.map((call) => call.lang)), ['en-US', 'ru-RU']);

  await page.locator('#nextBtn').click();
  assert.notEqual(await page.locator('#wordText').textContent(), firstLemma, 'the next card should not immediately repeat');
  assert.equal(imageRequests.length, 0, 'planned assets must not generate broken image requests');

  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'mobile layout should not overflow horizontally');
  assert.deepEqual(pageErrors, [], 'page should have no browser errors');
  console.log('Browser QA passed: Telegram mock, draft status, planned-image placeholder, reveal, examples, EN/RU speech, no-repeat selection, no broken image requests, and 390px layout.');
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
