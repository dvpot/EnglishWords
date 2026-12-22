import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import { approveFixtureEntries, decodedWebpFixtures, plannedContentFixture, writeFixtureAssets } from '../tests/helpers/content-fixtures.mjs';
import { prepareProjectSandbox, writeSandboxContent } from '../tests/helpers/project-sandbox.mjs';
import { validateContent } from './content-validation.mjs';

const previewUrl = 'http://127.0.0.1:4173/';
const rootDir = mkdtempSync(join(tmpdir(), 'englishwords-browser-qa-'));
prepareProjectSandbox(rootDir);

const fixture = plannedContentFixture();
const [appleEntry, bookEntry, runEntry] = fixture.catalog.entries;
const appleId = appleEntry.id;
const bookId = bookEntry.id;
const runId = runEntry.id;
const webps = await decodedWebpFixtures(2);
approveFixtureEntries(fixture, [0, 2], webps);
writeSandboxContent(rootDir, fixture);
writeFixtureAssets(rootDir, fixture.assetBytes);
await validateContent({ ...fixture, rootDir, mode: 'draft' });

const vite = join(rootDir, 'node_modules/vite/bin/vite.js');
const server = spawn(process.execPath, [vite, '--mode', 'draft', '--host', '127.0.0.1', '--port', '4173', '--strictPort', '--config', join(rootDir, 'vite.config.js')], {
  cwd: rootDir,
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverOutput = '';
server.stdout.on('data', (data) => { serverOutput += data.toString(); });
server.stderr.on('data', (data) => { serverOutput += data.toString(); });

let browser;
let releaseStaleRequest;
try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (server.exitCode !== null) throw new Error(`Vite QA server exited early: ${serverOutput}`);
    try {
      const response = await fetch(previewUrl);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      // The local fixture server is still starting.
    }
    await delay(250);
  }
  assert.ok(ready, `Vite QA server did not start: ${serverOutput}`);

  browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  const imageRequests = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('404 (Not Found)')) pageErrors.push(message.text());
  });
  page.on('request', (request) => {
    if (request.url().includes('/assets/vocabulary/')) imageRequests.push(request.url());
  });
  await page.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({
    status: 200,
    contentType: 'text/javascript',
    body: 'window.__telegramApiMockLoaded = true;',
  }));
  await page.route(`**/assets/vocabulary/${runId}.webp`, (route) => route.fulfill({
    status: 404,
    contentType: 'text/plain',
    body: 'fixture image failure',
  }));
  await page.addInitScript(() => {
    window.Telegram = {
      WebApp: {
        ready() { window.__telegramReady = true; },
        initDataUnsafe: { user: { first_name: 'QA learner' } },
      },
    };
    const randomValues = [0, 0, 0.99];
    Math.random = () => randomValues.length ? randomValues.shift() : 0;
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
  assert.equal(await page.locator('#contentStatus').isVisible(), true, 'draft status should be visible');
  const attribution = page.locator('#pronunciationAttribution');
  assert.equal(await attribution.locator('summary').textContent(), 'Источники произношения и лицензии');
  await attribution.locator('summary').click();
  assert.equal(await attribution.locator('a[href*="cmudict/tree/74790861f652b15e4ac49015a90074ad62a27690"]').count(), 1,
    'attribution should identify the pinned CMUdict revision');
  assert.equal(await attribution.locator('a[href="./licenses/CMUDICT-LICENSE.txt"]').count(), 1,
    'attribution should provide the complete CMUdict license in the Mini App payload');
  assert.equal(await attribution.locator('a[href*="wiktionary.org"], a[href*="dictionary.cambridge.org"], a[href*="cmudict-ipa-candidate-v1.json"]').count(), 0,
    'attribution should not expose historical source sets or the pre-acceptance candidate');
  assert.equal(await page.locator('#wordText').textContent(), '', 'the English answer should be absent in the initial RU→EN prompt');
  assert.equal(await page.locator('#translationText').textContent(), appleEntry.meaning.ru, 'the Russian prompt should be visible');
  assert.equal(await page.locator('#imageArea').isVisible(), false, 'the approved image must stay hidden before reveal');
  assert.equal(imageRequests.some((url) => url.includes(`${appleId}.webp`)), false, 'the answer image must not load before reveal');
  await page.locator('#showAnswerBtn').focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#wordText').textContent(), 'apple', 'revealing should display the English answer');
  const approvedImage = page.locator('#imageArea img');
  await approvedImage.waitFor();
  await approvedImage.evaluate((image) => image.decode());
  assert.deepEqual(await approvedImage.evaluate((image) => ({
    complete: image.complete,
    width: image.naturalWidth,
    height: image.naturalHeight,
  })), { complete: true, width: 512, height: 512 }, 'approved WebP should decode and render in Chromium');
  assert.match(await page.locator('#exampleRu').textContent(), /[А-Яа-яЁё]/, 'Russian example should render');

  assert.equal(await page.locator('#wordField').getAttribute('aria-expanded'), 'true', 'Enter should reveal the card');
  assert.ok((await page.locator('#wordText').getAttribute('class')).includes('visible'));
  assert.ok((await page.locator('#exampleEn').getAttribute('class')).includes('visible'));
  assert.equal(await page.locator('#transText').textContent(), appleEntry.pronunciation.ipa, 'verified IPA should match the accepted catalog value');
  await page.locator('#speakEN_small').click();
  await page.locator('#speakRU_small').click();
  assert.deepEqual(await page.evaluate(() => window.__speechCalls.map((call) => call.lang)), ['en-US', 'ru-RU']);

  await page.locator('#rememberedBtn').click();
  await page.locator('#nextBtn').click();
  assert.equal(await page.locator('#wordText').textContent(), '');
  assert.equal(await page.locator('#translationText').textContent(), bookEntry.meaning.ru);
  assert.equal(await page.locator('#imageArea').isVisible(), false);
  assert.equal(await page.locator('#imageArea img').count(), 0, 'planned asset should stay absent before reveal');
  assert.equal(imageRequests.some((url) => url.includes(`${bookId}.webp`)), false, 'planned image must not be requested');
  await page.locator('#showAnswerBtn').focus();
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#wordField').getAttribute('aria-expanded'), 'true', 'Space should reveal the card');
  assert.equal(await page.locator('#imageArea .image-placeholder').textContent(), 'Иллюстрация готовится');
  assert.equal(await page.locator('#transText').textContent(), bookEntry.pronunciation.ipa, 'accepted cards should display their reviewed IPA');

  await page.locator('#rememberedBtn').click();
  await page.locator('#nextBtn').click();
  assert.equal(await page.locator('#wordText').textContent(), '');
  assert.equal(await page.locator('#translationText').textContent(), runEntry.meaning.ru);
  await page.locator('#showAnswerBtn').click();
  await page.locator('#imageArea .image-placeholder').waitFor();
  assert.equal(await page.locator('#imageArea img').count(), 0, 'failed approved image should fall back to the placeholder');
  assert.ok(imageRequests.some((url) => url.includes(`${runId}.webp`)), 'approved image failure scenario should make one request');
  assert.deepEqual(imageRequests.map((url) => url.match(/ew-[0-9]+\.webp/)?.[0]), [`${appleId}.webp`, `${runId}.webp`]);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'mobile layout should not overflow');
  assert.deepEqual(pageErrors, [], 'primary browser scenario should have no unexpected errors');

  const stalePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await stalePage.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({ status: 200, body: '' }));
  let notifyStaleRequest;
  const staleRequestSeen = new Promise((resolve) => { notifyStaleRequest = resolve; });
  const oldImageResponse = new Promise((resolve) => { releaseStaleRequest = resolve; });
  await stalePage.route(`**/assets/vocabulary/${appleId}.webp`, async (route) => {
    notifyStaleRequest();
    await oldImageResponse;
    await route.fulfill({ status: 404, body: 'stale fixture image failure' });
  });
  await stalePage.addInitScript(() => { Math.random = () => 0; });
  await stalePage.goto(previewUrl, { waitUntil: 'domcontentloaded' });
  await stalePage.locator('#showAnswerBtn').click();
  await staleRequestSeen;
  assert.equal(await stalePage.locator('#username').textContent(), 'Привет!', 'browser-only context should use the fallback greeting');
  await stalePage.locator('#imageArea img').evaluate((image) => { window.__staleImage = image; });
  await stalePage.locator('#rememberedBtn').click();
  await stalePage.locator('#nextBtn').click();
  assert.equal(await stalePage.locator('#translationText').textContent(), bookEntry.meaning.ru);
  await stalePage.evaluate(() => window.__staleImage.dispatchEvent(new Event('error')));
  assert.equal(await stalePage.locator('#imageArea').isVisible(), false, 'stale error callback must not reveal or replace the current card visual');
  releaseStaleRequest();
  await delay(200);
  assert.equal(await stalePage.locator('#translationText').textContent(), bookEntry.meaning.ru);
  assert.equal(await stalePage.locator('#imageArea img').count(), 0);
  await stalePage.close();

  console.log('Browser QA passed: approved WebP decoding, planned placeholder/no request, current image failure fallback, stale error callback, seeded no-repeat selection, keyboard reveal, Telegram and browser-only contexts, EN/RU speech, and 390px layout.');
} finally {
  releaseStaleRequest?.();
  await browser?.close();
  server.kill('SIGTERM');
  rmSync(rootDir, { recursive: true, force: true });
}
