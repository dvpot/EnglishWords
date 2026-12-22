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
    const utterances = [];
    const state = { cancels: 0 };
    const listeners = new Map();
    let voices = new URL(location.href).searchParams.has('no-voice')
      ? []
      : [{ lang: 'en-US', name: 'QA English (United States)', localService: true }];
    if (new URL(location.href).searchParams.has('remote-voice')) {
      voices = [{ lang: 'en-US', name: 'QA Remote English', localService: false }];
    }
    window.SpeechSynthesisUtterance = class {
      constructor(text) { this.text = text; }
    };
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => voices,
        cancel() { state.cancels += 1; },
        addEventListener(name, listener) {
          const current = listeners.get(name) ?? new Set();
          current.add(listener);
          listeners.set(name, current);
        },
        dispatchEvent(event) {
          for (const listener of listeners.get(event.type) ?? []) listener(event);
        },
        speak(utterance) {
          utterances.push(utterance);
          calls.push({ text: utterance.text, lang: utterance.lang, voice: utterance.voice?.name });
        },
      },
    });
    window.__speechCalls = calls;
    window.__speechUtterances = utterances;
    window.__speechState = state;
    window.__setVoices = (next) => { voices = next; };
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
  assert.match(await page.locator('#listeningNote').textContent(), /локальный синтез en-us.*удалённые голоса не запускаются.*не запись носителя/i);
  assert.equal(await page.locator('#wordText').textContent(), '', 'listening mode must hide the answer spelling before selection');
  assert.equal(await page.locator('#translationText').textContent(), '', 'listening mode must hide translations before selection');
  assert.equal(await page.locator('#imageArea').isVisible(), false, 'listening mode must hide the approved illustration before selection');
  assert.equal(await page.evaluate(() => window.__speechCalls.length), 0, 'audio must not autoplay');
  await page.locator('#listeningButton').click();
  assert.deepEqual(await page.evaluate(() => window.__speechCalls[0]), {
    text: 'mother',
    lang: 'en-US',
    voice: 'QA English (United States)',
  });

  const cancelsBeforeModeChange = await page.evaluate(() => window.__speechState.cancels);
  await page.locator('#modeChoice').click();
  assert.ok(await page.evaluate(() => window.__speechState.cancels) > cancelsBeforeModeChange,
    'switching study modes must stop active speech');
  assert.equal(await page.locator('#choiceOptions button').count(), 4);
  assert.equal(await page.locator('#imageArea').isVisible(), false, 'choice mode must not reveal the answer through the image');
  assert.equal(await page.locator('#wordText').textContent(), '', 'choice mode must keep the answer hidden before selection');
  assert.equal(await page.locator('#translationText').textContent(), '', 'choice mode must keep the answer hidden before selection');
  assert.equal(await page.locator('#speakEN_small').isVisible(), false, 'answer speech must stay hidden before selection');
  await page.locator('#choiceOptions button').evaluateAll((buttons) => {
    const incorrect = buttons.find((button) => button.textContent.trim() !== 'мама');
    if (!incorrect) throw new Error('No incorrect answer was offered');
    incorrect.click();
  });
  assert.match(await page.locator('#choiceFeedback').textContent(), /верный ответ: мама/i);
  assert.equal(await page.locator('#wordText').textContent(), 'mother');
  assert.equal(await page.locator('#translationText').textContent(), 'мама');
  assert.notEqual(await page.locator('#transText').textContent(), '');
  assert.notEqual(await page.locator('#exampleEn').textContent(), '');
  assert.notEqual(await page.locator('#exampleRu').textContent(), '');
  assert.equal(await page.locator('#wordField').isVisible(), true);
  assert.equal(await page.locator('#translationField').isVisible(), true);
  assert.equal(await page.locator('#speakEN_small').isVisible(), true);
  assert.equal(await page.locator('#imageArea').isVisible(), true);
  assert.equal(await page.evaluate(() => localStorage.getItem('englishwords:progress:starter-v1')), null,
    'answer correctness must not write an SRS review');
  await page.locator('#rememberedBtn').click();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('englishwords:progress:starter-v1')));
  assert.equal(stored.entries['ew-0001'].lastResult, 'remembered', 'only the explicit self-rating should write the SRS review');

  await page.locator('#modeRuEn').click();
  assert.equal(await page.locator('#wordText').textContent(), 'mother', 'a rated card remains revealed after switching to RU→EN');
  await page.locator('#modeChoice').click();
  assert.equal(await page.locator('#translationText').textContent(), 'мама', 'a rated card remains revealed after switching to quiz');
  assert.equal(await page.locator('#choiceOptions button:disabled').count(), 4, 'a rated card cannot be answered and rated again');

  await page.locator('#modeSummary').click();
  assert.equal(await page.locator('#summaryView').isVisible(), true);
  assert.match(await page.locator('#summaryView').textContent(), /изучено\s*1\s*из\s*150/i);
  assert.match(await page.locator('#summaryView').textContent(), /оценок\s*1/i);
  const cancelsBeforeSummary = await page.evaluate(() => window.__speechState.cancels);
  await page.locator('#modeListening').click();
  await page.locator('#listeningButton').click();
  await page.locator('#modeSummary').click();
  assert.ok(await page.evaluate(() => window.__speechState.cancels) > cancelsBeforeSummary,
    'opening the progress summary must stop active speech');

  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('#deleteProgressBtn').click();
  await page.waitForFunction(() => document.querySelector('#summaryReviewed')?.textContent === '0 из 150');
  assert.match(await page.locator('#summaryView').textContent(), /оценок\s*0/i,
    'deleting progress while summary is visible must refresh the summary');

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

  const remoteVoicePage = await context.newPage();
  await remoteVoicePage.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({ status: 200, body: '' }));
  await remoteVoicePage.goto(`${baseUrl}?remote-voice`, { waitUntil: 'networkidle' });
  assert.equal(await remoteVoicePage.locator('#modeListening').isDisabled(), true,
    'remote speech voices must not be used for listening mode');
  assert.match(await remoteVoicePage.locator('#listeningNote').textContent(), /удалённые голоса не запускаются/i);
  await remoteVoicePage.close();

  const errorPage = await context.newPage();
  await errorPage.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({ status: 200, body: '' }));
  await errorPage.goto(baseUrl, { waitUntil: 'networkidle' });
  await errorPage.locator('#modeListening').click();
  await errorPage.locator('#listeningButton').click();
  const cancelsBeforeVoiceRemoval = await errorPage.evaluate(() => window.__speechState.cancels);
  await errorPage.evaluate(() => {
    window.__setVoices([{ lang: 'en-US', name: 'Remote English', localService: false }]);
    window.speechSynthesis.dispatchEvent(new Event('voiceschanged'));
  });
  assert.equal(await errorPage.locator('#modeListening').isDisabled(), true,
    'a disappearing local voice must disable listening mode');
  assert.ok(await errorPage.evaluate(() => window.__speechState.cancels) > cancelsBeforeVoiceRemoval,
    'a disappearing local voice must stop the active utterance');
  assert.match(await errorPage.locator('#progressStatus').textContent(), /голос en-us исчез или стал недоступен/i);
  await errorPage.close();

  const failurePage = await context.newPage();
  await failurePage.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({ status: 200, body: '' }));
  await failurePage.goto(baseUrl, { waitUntil: 'networkidle' });
  await failurePage.locator('#modeListening').click();
  await failurePage.locator('#listeningButton').click();
  await failurePage.evaluate(() => window.__speechUtterances.at(-1).onerror({ error: 'synthesis-failed' }));
  assert.equal(await failurePage.locator('#modeListening').isDisabled(), true,
    'an asynchronous synthesis failure must disable listening mode');
  assert.match(await failurePage.locator('#progressStatus').textContent(), /локальный голос en-us не удалось использовать/i);
  await failurePage.close();

  const summaryPage = await context.newPage();
  await summaryPage.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({ status: 200, body: '' }));
  await summaryPage.addInitScript(() => {
    const events = {};
    const requests = [];
    let pendingSummary;
    let afterDelete = false;
    let getProgressCount = 0;
    const snapshot = (reviewed, generation = 0) => ({
      generation,
      entries: [],
      summary: { reviewed, due: 0, new: 150 - reviewed, total: 150 },
    });
    const webApp = {
      initDataUnsafe: { user: { first_name: 'QA' } },
      ready() {},
      onEvent(name, handler) { events[name] = handler; },
      Serverless: {
        call(name, input, callback) {
          requests.push({ name, input });
          if (name === 'getNextEntry') {
            callback(null, afterDelete
              ? { entryId: null, generation: 1, nextDueAt: null }
              : { entryId: 'ew-0001', generation: 0, expectedRevision: 0, reason: 'new' });
            return;
          }
          if (name === 'getProgress') {
            getProgressCount += 1;
            if (getProgressCount === 2) {
              pendingSummary = callback;
              return;
            }
            callback(null, afterDelete ? snapshot(0, 1) : snapshot(getProgressCount === 1 ? 0 : 1));
            return;
          }
          if (name === 'deleteProgress') {
            afterDelete = true;
            callback(null, { generation: 1, alreadyApplied: false });
            return;
          }
          callback(new Error(`Unexpected endpoint ${name}`));
        },
      },
    };
    window.Telegram = { WebApp: webApp };
    window.__summaryMock = {
      events,
      requests,
      resolveStale() { pendingSummary?.(null, snapshot(0)); },
    };
  });
  await summaryPage.goto(baseUrl, { waitUntil: 'networkidle' });
  await summaryPage.locator('#modeListening').click();
  await summaryPage.locator('#listeningButton').click();
  const beforeHidden = await summaryPage.evaluate(() => window.__speechState.cancels);
  await summaryPage.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.ok(await summaryPage.evaluate(() => window.__speechState.cancels) > beforeHidden,
    'page visibility loss must stop speech');
  await summaryPage.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, value: false }));
  await summaryPage.locator('#listeningButton').click();
  const beforeDeactivate = await summaryPage.evaluate(() => window.__speechState.cancels);
  const speechCallsBeforeDeactivate = await summaryPage.evaluate(() => window.__speechCalls.length);
  await summaryPage.evaluate(() => window.__summaryMock.events.deactivated());
  assert.ok(await summaryPage.evaluate(() => window.__speechState.cancels) > beforeDeactivate,
    'Telegram deactivation must stop speech');
  await summaryPage.evaluate(() => window.__summaryMock.events.activated());
  assert.equal(await summaryPage.evaluate(() => window.__speechCalls.length), speechCallsBeforeDeactivate,
    'Telegram activation must not resume speech automatically');

  await summaryPage.locator('#modeSummary').click();
  await summaryPage.waitForFunction(() => window.__summaryMock.requests.filter((request) => request.name === 'getProgress').length === 2);
  await summaryPage.locator('#modeEnRu').click();
  await summaryPage.locator('#modeSummary').click();
  await summaryPage.waitForFunction(() => document.querySelector('#summaryReviewed')?.textContent === '1 из 150');
  await summaryPage.evaluate(() => window.__summaryMock.resolveStale());
  await summaryPage.waitForTimeout(30);
  assert.equal(await summaryPage.locator('#summaryReviewed').textContent(), '1 из 150',
    'a stale in-flight summary response must not overwrite a newer result');
  summaryPage.once('dialog', (dialog) => dialog.accept());
  await summaryPage.locator('#deleteProgressBtn').click();
  await summaryPage.waitForFunction(() => document.querySelector('#summaryReviewed')?.textContent === '0 из 150');
  assert.equal(await summaryPage.locator('#summaryAgain').textContent(), '0');
  await summaryPage.close();

  assert.deepEqual(errors, []);
  console.log('Learning modes browser QA passed: answer privacy/reveal, rated-card mode switches, four-option quiz, SRS summary refresh/race, local en-US listening and lifecycle.');
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
  await new Promise((resolve) => server.once('exit', resolve));
}
