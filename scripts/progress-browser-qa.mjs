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
    const rows = new Map();
    const calls = [];
    let generation = 0;
    let forceConflict = false;
    let forceFailure = false;
    window.__progressMock = {
      calls,
      setConflict() { forceConflict = true; },
      setFailure() { forceFailure = true; },
      get generation() { return generation; },
    };
    window.Telegram = {
      WebApp: {
        ready() {},
        initDataUnsafe: { user: { first_name: 'QA learner' } },
        Serverless: {
          call(name, input, callback) {
            calls.push({ name, input });
            if (name === 'getProgress') {
              const entries = [...rows.values()];
              callback(null, { generation, entries, summary: { reviewed: entries.length, due: 0, new: 150 - entries.length, total: 150 } });
              return;
            }
            if (name === 'getNextEntry') {
              const entryId = Array.from({ length: 150 }, (_, index) => `ew-${String(index + 1).padStart(4, '0')}`).find((id) => !rows.has(id));
              callback(null, entryId
                ? { entryId, reason: 'new', expectedRevision: 0, generation }
                : { entryId: null, reason: 'waiting', generation, nextDueAt: null });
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
              const expected = current?.revision ?? 0;
              if (input.expectedGeneration !== generation || input.expectedRevision !== expected) {
                callback({ type: 'ENDPOINT_ERROR', parameters: { code: 'REVISION_CONFLICT' } });
                return;
              }
              const row = { entryId: input.entryId, generation, revision: expected + 1, dueAt: 1_900_000_000, correctStreak: 1, reviewCount: expected + 1, againCount: input.result === 'again' ? 1 : 0, lastResult: input.result };
              rows.set(input.entryId, row);
              callback(null, row);
              return;
            }
            if (name === 'deleteProgress') {
              generation += 1;
              const deleted = rows.size;
              rows.clear();
              callback(null, { generation, deleted });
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
  await page.locator('#wordField').click();
  await page.locator('#rememberedBtn').waitFor({ state: 'visible' });
  await page.locator('#rememberedBtn').click();
  assert.match(await page.locator('#progressStatus').textContent(), /сохранена/i);
  assert.equal(await page.locator('#nextBtn').isEnabled(), true);
  await page.locator('#nextBtn').click();
  await page.waitForFunction((lemma) => document.querySelector('#wordText')?.textContent === lemma, sourceCatalog.entries[1].lemma);

  await page.evaluate(() => window.__progressMock.setConflict());
  await page.locator('#wordField').click();
  await page.locator('#againBtn').click();
  assert.match(await page.locator('#progressStatus').textContent(), /другом устройстве/i);
  assert.equal(await page.locator('#nextBtn').isEnabled(), true);
  assert.equal(await page.locator('#againBtn').isEnabled(), false, 'conflicted rating must not be retried with stale revision');

  page.once('dialog', async (dialog) => {
    assert.match(dialog.message(), /техническая запись без карточек и оценок/i);
    await dialog.accept();
  });
  await page.locator('#deleteProgressBtn').click();
  await page.waitForFunction(() => window.__progressMock.generation === 1);
  await page.waitForFunction((lemma) => document.querySelector('#wordText')?.textContent === lemma, sourceCatalog.entries[0].lemma);
  await page.evaluate(() => window.__progressMock.setFailure());
  await page.locator('#wordField').click();
  await page.locator('#rememberedBtn').click();
  assert.match(await page.locator('#progressStatus').textContent(), /изменения не записаны/i);
  assert.equal(await page.locator('#nextBtn').isEnabled(), false, 'failed writes must not be presented as completed progress');
  assert.equal(await page.locator('#rememberedBtn').isEnabled(), true, 'a failed write can be retried after an explicit error');
  await page.locator('#rememberedBtn').click();
  assert.match(await page.locator('#progressStatus').textContent(), /сохранена/i);
  const calls = await page.evaluate(() => window.__progressMock.calls);
  const save = calls.find((call) => call.name === 'saveReview');
  assert.ok(save);
  assert.equal(Object.hasOwn(save.input, 'userId'), false, 'client must never send Telegram identity');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  assert.deepEqual(errors, []);

  const browserOnly = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await browserOnly.route('https://telegram.org/js/telegram-web-app.js', (route) => route.fulfill({ status: 200, body: '' }));
  await browserOnly.goto(baseUrl, { waitUntil: 'networkidle' });
  await browserOnly.locator('#ratingActions').waitFor({ state: 'hidden' });
  assert.match(await browserOnly.locator('#progressStatus').textContent(), /прогресс не сохраняется в браузере/i);
  assert.deepEqual(errors, []);
  await browserOnly.close();

  console.log('Progress browser QA passed: Telegram reveal/rating, conflict state, progress deletion, user-id boundary and browser-only fallback.');
} finally {
  if (browser) await browser.close();
  if (server.exitCode === null) {
    server.kill('SIGTERM');
    await new Promise((resolve) => server.once('exit', resolve));
  }
}
