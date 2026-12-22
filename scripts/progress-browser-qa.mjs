import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';

const baseUrl = 'http://127.0.0.1:4174/';
const sourceCatalog = JSON.parse(readFileSync('data/content/starter-v1.json', 'utf8'));
const vite = join(process.cwd(), 'node_modules/vite/bin/vite.js');
const server = spawn(process.execPath, [vite, '--mode', 'draft', '--host', '127.0.0.1', '--port', '4174', '--strictPort'], {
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
    if (server.exitCode !== null) throw new Error(`Progress QA Vite server exited early: ${serverOutput}`);
    try {
      const response = await fetch(baseUrl);
      if (response.ok) { ready = true; break; }
    } catch {
      // Wait for the fixture server to bind its local port.
    }
    await delay(250);
  }
  assert.ok(ready, `Progress QA Vite server did not start: ${serverOutput}`);

  browser = await chromium.launch({
    headless: true,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  await page.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({ status: 200, body: '' }));
  await page.addInitScript(() => {
    const statePrefix = 'ew-progress-qa:';
    let restored = {};
    try {
      if (window.name.startsWith(statePrefix)) restored = JSON.parse(window.name.slice(statePrefix.length));
    } catch {
      restored = {};
    }
    const rows = new Map(Array.isArray(restored.rows) ? restored.rows : []);
    const calls = Array.isArray(restored.calls) ? restored.calls : [];
    let generation = Number.isSafeInteger(restored.generation) ? restored.generation : 0;
    let forceConflict = false;
    let forceFailure = false;
    let failDeleteAfterAdvance = false;
    let loseDeleteResponseAfterAdvance = false;
    const failInitialProgressRead = new URL(location.href).searchParams.has('fail-serverless');
    function persist() {
      window.name = `${statePrefix}${JSON.stringify({ generation, rows: [...rows.entries()], calls })}`;
    }
    window.__progressMock = {
      calls,
      setConflict() { forceConflict = true; },
      setFailure() { forceFailure = true; },
      setDeleteFailureAfterAdvance() { failDeleteAfterAdvance = true; },
      setDeleteResponseLostAfterAdvance() { loseDeleteResponseAfterAdvance = true; },
      seedProgress(entryId, result) {
        rows.set(entryId, {
          entryId,
          generation,
          revision: 1,
          dueAt: 1_900_000_000,
          correctStreak: result === 'again' ? 0 : 1,
          reviewCount: 1,
          againCount: result === 'again' ? 1 : 0,
          lastResult: result,
        });
        persist();
      },
      get rows() { return [...rows.values()]; },
      get generation() { return generation; },
    };
    window.Telegram = {
      WebApp: {
        ready() {},
        initDataUnsafe: { user: { first_name: 'QA learner' } },
        Serverless: {
          call(name, input, callback) {
            calls.push({ name, input });
            persist();
            if (name === 'getProgress') {
              if (failInitialProgressRead) {
                callback({ type: 'ENDPOINT_ERROR', parameters: { code: 'STORAGE_ERROR' } });
                return;
              }
              const entries = [...rows.values()].filter((row) => row.generation === generation);
              callback(null, { generation, entries, summary: { reviewed: entries.length, due: 0, new: 150 - entries.length, total: 150 } });
              return;
            }
            if (name === 'getNextEntry') {
              const ids = Array.from({ length: 150 }, (_, index) => `ew-${String(index + 1).padStart(4, '0')}`);
              const due = [...rows.values()].filter((row) => row.generation === generation && row.dueAt <= 1_800_000_000).sort((a, b) => a.dueAt - b.dueAt)[0];
              const entryId = due?.entryId ?? ids.find((id) => !rows.has(id));
              callback(null, entryId
                ? { entryId, reason: due ? 'due' : 'new', expectedRevision: due?.revision ?? 0, generation }
                : { entryId: null, reason: 'waiting', generation, nextDueAt: Math.min(...[...rows.values()].filter((row) => row.generation === generation).map((row) => row.dueAt)) });
              return;
            }
            if (name === 'saveReview') {
              if (forceFailure) {
                forceFailure = false;
                callback({ type: 'INTERNAL' });
                return;
              }
              if (forceConflict) {
                forceConflict = false;
                callback({ type: 'ENDPOINT_ERROR', parameters: { code: 'REVISION_CONFLICT' } });
                return;
              }
              const current = rows.get(input.entryId);
              const expected = current?.generation === generation ? current.revision : 0;
              if (input.expectedGeneration !== generation || input.expectedRevision !== expected) {
                callback({ type: 'ENDPOINT_ERROR', parameters: { code: 'REVISION_CONFLICT' } });
                return;
              }
              const nextStreak = input.result === 'again' ? 0 : Math.min((current?.correctStreak ?? 0) + 1, 5);
              const seconds = input.result === 'again' ? 600 : [86_400, 259_200, 604_800, 1_209_600, 2_592_000][nextStreak - 1];
              const row = { entryId: input.entryId, generation, revision: expected + 1, dueAt: 1_800_000_000 + seconds, correctStreak: nextStreak, reviewCount: (current?.generation === generation ? current.reviewCount : 0) + 1, againCount: (current?.generation === generation ? current.againCount : 0) + (input.result === 'again' ? 1 : 0), lastResult: input.result };
              rows.set(input.entryId, row);
              callback(null, row);
              return;
            }
            if (name === 'deleteProgress') {
              if (input.retryCleanupOnly) {
                if (input.expectedGeneration >= generation) {
                  callback({ type: 'ENDPOINT_ERROR', parameters: { code: 'GENERATION_CONFLICT' } });
                  return;
                }
              } else if (input.expectedGeneration === generation) {
                generation += 1;
              } else if (input.expectedGeneration !== generation - 1) {
                callback({ type: 'ENDPOINT_ERROR', parameters: { code: 'GENERATION_CONFLICT' } });
                return;
              }
              persist();
              if (failDeleteAfterAdvance) {
                failDeleteAfterAdvance = false;
                callback({ type: 'ENDPOINT_ERROR', parameters: { code: 'CLEANUP_PENDING' } });
                return;
              }
              const oldRows = [...rows.entries()].filter(([, row]) => row.generation < generation);
              for (const [entryId] of oldRows) rows.delete(entryId);
              persist();
              if (loseDeleteResponseAfterAdvance) {
                loseDeleteResponseAfterAdvance = false;
                callback({ type: 'INTERNAL' });
                return;
              }
              callback(null, { generation, deleted: oldRows.length, alreadyApplied: input.expectedGeneration < generation });
              return;
            }
            callback({ type: 'ENDPOINT_ERROR', parameters: { code: 'UNKNOWN_ENDPOINT' } });
          },
        },
      },
    };
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(baseUrl, { waitUntil: 'networkidle' });

  await page.locator('#rememberedBtn').waitFor({ state: 'hidden' });
  await page.locator('#showAnswerBtn').click();
  await page.locator('#rememberedBtn').waitFor({ state: 'visible' });
  await page.locator('#rememberedBtn').click();
  assert.match(await page.locator('#progressStatus').textContent(), /синхронизирована/i);
  assert.equal(await page.locator('#nextBtn').isEnabled(), true);
  await page.locator('#nextBtn').click();
  await page.waitForFunction((meaning) => document.querySelector('#translationText')?.textContent === meaning, sourceCatalog.entries[1].meaning.ru);

  await page.evaluate(() => window.__progressMock.setConflict());
  await page.locator('#showAnswerBtn').click();
  await page.locator('#againBtn').click();
  assert.match(await page.locator('#progressStatus').textContent(), /другом устройстве/i);
  assert.equal(await page.locator('#nextBtn').isEnabled(), true);
  assert.equal(await page.locator('#againBtn').isEnabled(), false, 'conflicted rating must not be retried with stale revision');

  await page.evaluate(() => window.__progressMock.setDeleteFailureAfterAdvance());
  page.once('dialog', async (dialog) => {
    assert.match(dialog.message(), /технические ID и generation сохранятся/i);
    await dialog.accept();
  });
  await page.locator('#deleteProgressBtn').click();
  await page.waitForFunction(() => window.__progressMock.generation === 1);
  assert.match(await page.locator('#progressStatus').textContent(), /исходное поколение сохранено/i);
  assert.equal(await page.locator('#deleteProgressBtn').textContent(), 'Завершить очистку');
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('#deleteProgressBtn').waitFor({ state: 'visible' });
  await page.waitForFunction(() => window.__progressMock.generation === 1);
  assert.equal(await page.locator('#deleteProgressBtn').textContent(), 'Завершить очистку', 'reload must restore cleanup-only state');
  // Simulate a review saved by a second device after the generation bump and before cleanup retry.
  await page.evaluate(() => window.__progressMock.seedProgress('ew-0002', 'again'));
  page.once('dialog', async (dialog) => {
    assert.match(dialog.message(), /завершить ранее начатую очистку/i);
    await dialog.accept();
  });
  await page.locator('#deleteProgressBtn').click();
  await page.waitForFunction(() => window.__progressMock.rows.some((row) => row.entryId === 'ew-0002' && row.generation === 1));
  assert.match(await page.locator('#progressStatus').textContent(), /предыдущая очистка завершена.*новые записи сохранены/i);
  const deleteCalls = await page.evaluate(() => window.__progressMock.calls.filter((call) => call.name === 'deleteProgress'));
  assert.deepEqual(deleteCalls.map((call) => [call.input.expectedGeneration, call.input.retryCleanupOnly]), [[0, false], [0, true]]);
  await page.waitForFunction((meaning) => document.querySelector('#translationText')?.textContent === meaning, sourceCatalog.entries[0].meaning.ru);

  await page.evaluate(() => window.__progressMock.setDeleteResponseLostAfterAdvance());
  page.once('dialog', async (dialog) => { await dialog.accept(); });
  await page.locator('#deleteProgressBtn').click();
  await page.waitForFunction(() => window.__progressMock.generation === 2);
  assert.match(await page.locator('#progressStatus').textContent(), /исходное поколение сохранено/i);
  assert.equal(await page.locator('#deleteProgressBtn').textContent(), 'Завершить очистку');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__progressMock.generation === 2);
  // A second device creates a row in generation 2 after the successful delete whose response was lost.
  await page.evaluate(() => window.__progressMock.seedProgress('ew-0003', 'remembered'));
  page.once('dialog', async (dialog) => { await dialog.accept(); });
  await page.locator('#deleteProgressBtn').click();
  await page.waitForFunction(() => window.__progressMock.rows.some((row) => row.entryId === 'ew-0003' && row.generation === 2));
  const allDeleteCalls = await page.evaluate(() => window.__progressMock.calls.filter((call) => call.name === 'deleteProgress'));
  assert.deepEqual(allDeleteCalls.map((call) => [call.input.expectedGeneration, call.input.retryCleanupOnly]), [
    [0, false], [0, true], [1, false], [1, true],
  ]);

  await page.evaluate(() => window.__progressMock.setFailure());
  await page.locator('#showAnswerBtn').click();
  await page.locator('#rememberedBtn').click();
  assert.match(await page.locator('#progressStatus').textContent(), /изменения не записаны/i);
  assert.equal(await page.locator('#nextBtn').isEnabled(), false, 'failed writes must not be presented as completed progress');
  assert.equal(await page.locator('#rememberedBtn').isEnabled(), true, 'a failed write can be retried after an explicit error');
  await page.locator('#rememberedBtn').click();
  assert.match(await page.locator('#progressStatus').textContent(), /синхронизирована/i);
  const calls = await page.evaluate(() => window.__progressMock.calls);
  const save = calls.find((call) => call.name === 'saveReview');
  assert.ok(save);
  assert.equal(Object.hasOwn(save.input, 'userId'), false, 'client must never send Telegram identity');
  assert.equal(await page.evaluate(() => localStorage.getItem('englishwords:progress:starter-v1')), null, 'Telegram progress must never fall back to browser local storage');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  assert.deepEqual(errors, []);

  const browserOnly = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await browserOnly.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({ status: 200, body: '' }));
  await browserOnly.goto(baseUrl, { waitUntil: 'networkidle' });
  await browserOnly.locator('#ratingActions').waitFor({ state: 'hidden' });
  assert.match(await browserOnly.locator('#progressStatus').textContent(), /локальный прогресс: изучено 0/i);
  assert.match(await browserOnly.locator('#privacyNotice').textContent(), /localStorage этого браузерного профиля/i);
  await browserOnly.locator('#showAnswerBtn').click();
  await browserOnly.locator('#rememberedBtn').click();
  assert.match(await browserOnly.locator('#progressStatus').textContent(), /оценка сохранена локально/i);
  assert.equal(await browserOnly.evaluate(() => JSON.parse(localStorage.getItem('englishwords:progress:starter-v1')).entries['ew-0001'].reviewCount), 1);
  await browserOnly.reload({ waitUntil: 'networkidle' });
  assert.match(await browserOnly.locator('#progressStatus').textContent(), /локальный прогресс: изучено 1/i);
  await browserOnly.waitForFunction((meaning) => document.querySelector('#translationText')?.textContent === meaning, sourceCatalog.entries[1].meaning.ru);

  const isolatedBrowser = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await isolatedBrowser.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({ status: 200, body: '' }));
  await isolatedBrowser.goto(baseUrl, { waitUntil: 'networkidle' });
  assert.match(await isolatedBrowser.locator('#progressStatus').textContent(), /локальный прогресс: изучено 0/i);
  assert.equal(await isolatedBrowser.evaluate(() => localStorage.getItem('englishwords:progress:starter-v1')), null);
  browserOnly.once('dialog', async (dialog) => {
    assert.match(dialog.message(), /удалить локальный учебный прогресс/i);
    await dialog.accept();
  });
  await browserOnly.locator('#deleteProgressBtn').click();
  assert.equal(await browserOnly.evaluate(() => localStorage.getItem('englishwords:progress:starter-v1')), null);
  assert.match(await browserOnly.locator('#progressStatus').textContent(), /локальная запись прогресса удалена/i);
  await isolatedBrowser.close();

  const remoteFailure = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const remoteErrors = [];
  remoteFailure.on('pageerror', (error) => remoteErrors.push(error.message));
  await remoteFailure.addInitScript(() => {
    window.Telegram = {
      WebApp: {
        ready() {},
        Serverless: {
          call(name, input, callback) {
            callback({ type: 'ENDPOINT_ERROR', parameters: { code: 'STORAGE_ERROR' } });
          },
        },
      },
    };
  });
  await remoteFailure.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({ status: 200, body: '' }));
  await remoteFailure.goto(`${baseUrl}?fail-serverless=1`, { waitUntil: 'networkidle' });
  await remoteFailure.locator('#ratingActions').waitFor({ state: 'hidden' });
  assert.match(await remoteFailure.locator('#privacyNotice').textContent(), /числовым Telegram ID/i);
  assert.equal(await remoteFailure.evaluate(() => localStorage.getItem('englishwords:progress:starter-v1')), null);
  assert.deepEqual(remoteErrors, []);
  await remoteFailure.close();
  assert.deepEqual(errors, []);
  await browserOnly.close();

  console.log('Progress browser QA passed: Telegram CAS, CLEANUP_PENDING and lost-response retries after reload, second-device progress preservation, browser local save/reload/isolation/delete, privacy disclosure, and no local fallback on Telegram errors.');
} finally {
  if (browser) await browser.close();
  if (server.exitCode === null) {
    server.kill('SIGTERM');
    await new Promise((resolve) => server.once('exit', resolve));
  }
}
