import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const baseUrl = 'http://127.0.0.1:4176/';
const vite = join(process.cwd(), 'node_modules/vite/bin/vite.js');
const server = spawn(process.execPath, [vite, '--mode', 'draft', '--host', '127.0.0.1', '--port', '4176', '--strictPort'], {
  cwd: process.cwd(),
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverOutput = '';
server.stdout.on('data', (data) => { serverOutput += data.toString(); });
server.stderr.on('data', (data) => { serverOutput += data.toString(); });
let browser;

try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (server.exitCode !== null) throw new Error(`Learning modes QA Vite server exited early: ${serverOutput}`);
    try {
      const response = await fetch(baseUrl);
      if (response.ok) { ready = true; break; }
    } catch {
      // Wait for the local fixture server to bind its port.
    }
    await delay(250);
  }
  assert.ok(ready, `Learning modes QA Vite server did not start: ${serverOutput}`);

  browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => {
    const calls = [];
    const voice = { lang: 'en-US', name: 'QA English (United States)' };
    window.SpeechSynthesisUtterance = class {
      constructor(text) { this.text = text; }
    };
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => new URL(location.href).searchParams.has('no-voice') ? [] : [voice],
        cancel() {},
        speak(utterance) { calls.push({ text: utterance.text, lang: utterance.lang, voice: utterance.voice?.name }); },
      },
    });
    window.__speechCalls = calls;
  });
  const page = await context.newPage();
  const errors = [];
  await page.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({ status: 200, body: '' }));
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(baseUrl, { waitUntil: 'networkidle' });

  await page.locator('#modeRuEn').click();
  assert.equal(await page.locator('#translationText').textContent(), 'мама');
  assert.equal(await page.locator('#wordText').textContent(), '');
  assert.equal(await page.locator('#imageArea').isVisible(), false, 'the illustration must not reveal the English answer');

  await page.locator('#modeEnRu').click();
  assert.equal(await page.locator('#wordText').textContent(), 'mother');
  assert.equal(await page.locator('#translationText').textContent(), '');
  assert.equal(await page.locator('#imageArea').isVisible(), false, 'the illustration must stay hidden before reveal');
  await page.locator('#showAnswerBtn').click();
  assert.equal(await page.locator('#translationText').textContent(), 'мама');
  assert.equal(await page.locator('#imageArea').isVisible(), true);

  await page.locator('#modeListening').click();
  assert.match(await page.locator('#listeningNote').textContent(), /синтез речи en-us.*не запись носителя/i);
  assert.equal(await page.evaluate(() => window.__speechCalls.length), 0, 'audio must not autoplay');
  await page.locator('#listeningButton').click();
  assert.deepEqual(await page.evaluate(() => window.__speechCalls[0]), {
    text: 'mother',
    lang: 'en-US',
    voice: 'QA English (United States)',
  });

  await page.locator('#modeChoice').click();
  assert.equal(await page.locator('#choiceOptions button').count(), 4);
  assert.equal(await page.locator('#imageArea').isVisible(), false, 'choice mode must not reveal the answer through the image');
  await page.locator('#choiceOptions button').evaluateAll((buttons) => {
    const incorrect = buttons.find((button) => button.textContent.trim() !== 'мама');
    if (!incorrect) throw new Error('No incorrect answer was offered');
    incorrect.click();
  });
  assert.match(await page.locator('#choiceFeedback').textContent(), /верный ответ: мама/i);
  assert.equal(await page.evaluate(() => localStorage.getItem('englishwords:progress:starter-v1')), null,
    'answer correctness must not write an SRS review');
  await page.locator('#rememberedBtn').click();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('englishwords:progress:starter-v1')));
  assert.equal(stored.entries['ew-0001'].lastResult, 'remembered', 'only the explicit self-rating should write the SRS review');

  await page.locator('#modeSummary').click();
  assert.equal(await page.locator('#summaryView').isVisible(), true);
  assert.match(await page.locator('#summaryView').textContent(), /изучено\s*1\s*из\s*150/i);
  assert.match(await page.locator('#summaryView').textContent(), /оценок\s*1/i);
  await page.setViewportSize({ width: 320, height: 568 });
  const compactLayout = await page.evaluate(() => ({
    viewportWidth: document.documentElement.clientWidth,
    contentWidth: document.documentElement.scrollWidth,
    modeButtonHeight: document.querySelector('#modeChoice').getBoundingClientRect().height,
  }));
  assert.equal(compactLayout.contentWidth, compactLayout.viewportWidth, 'mode controls must not cause horizontal scrolling at 320px');
  assert.ok(compactLayout.modeButtonHeight >= 44, 'mode controls must keep a mobile touch target of at least 44px');

  const noVoicePage = await context.newPage();
  await noVoicePage.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({ status: 200, body: '' }));
  await noVoicePage.goto(`${baseUrl}?no-voice`, { waitUntil: 'networkidle' });
  assert.equal(await noVoicePage.locator('#modeListening').isDisabled(), true);
  assert.match(await noVoicePage.locator('#modeListening').textContent(), /недоступно/i);
  await noVoicePage.close();

  assert.deepEqual(errors, []);
  console.log('Learning modes browser QA passed: answer privacy, four-option quiz, explicit rating, en-US listening, and SRS summary.');
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
  await new Promise((resolve) => server.once('exit', resolve));
}
