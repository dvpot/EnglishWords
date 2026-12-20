import assert from 'node:assert/strict';
import test from 'node:test';
import { createLocalProgressStore } from '../app/src/local-progress.js';

const entries = [
  { id: 'ew-0001', category: 'basics' },
  { id: 'ew-0002', category: 'food' },
];

function makeStorage() {
  const data = new Map();
  return {
    getItem(key) { return data.get(key) ?? null; },
    setItem(key, value) { data.set(key, String(value)); },
    removeItem(key) { data.delete(key); },
    data,
  };
}

test('browser progress survives store recreation and reload-shaped reads in the same storage scope', () => {
  const storage = makeStorage();
  const store = createLocalProgressStore({ storage, entries });
  const now = 1_800_000_000;
  assert.deepEqual(store.getSnapshot(now).summary, { reviewed: 0, due: 0, new: 2, total: 2 });
  assert.equal(store.saveReview({ entryId: 'ew-0001', result: 'remembered', expectedRevision: 0, now }).dueAt, now + 86_400);
  const persisted = JSON.parse(storage.getItem('englishwords:progress:starter-v1'));
  assert.equal(Object.hasOwn(persisted, 'userId'), false);
  assert.equal(Object.hasOwn(persisted.entries['ew-0001'], 'userId'), false);

  const afterReload = createLocalProgressStore({ storage, entries });
  const snapshot = afterReload.getSnapshot(now + 1);
  assert.deepEqual(snapshot.summary, { reviewed: 1, due: 0, new: 1, total: 2 });
  assert.equal(afterReload.getNextEntry(now + 1).entryId, 'ew-0002');
  assert.equal(afterReload.getNextEntry(now + 86_400).entryId, 'ew-0001');
});

test('browser progress uses the approved SRS intervals and resets the again streak', () => {
  const store = createLocalProgressStore({ storage: makeStorage(), entries });
  const intervals = [86_400, 259_200, 604_800, 1_209_600, 2_592_000, 2_592_000];
  let now = 1_800_000_000;
  let expectedRevision = 0;
  for (const [index, interval] of intervals.entries()) {
    const row = store.saveReview({ entryId: 'ew-0001', result: 'remembered', expectedRevision, now });
    assert.equal(row.correctStreak, Math.min(index + 1, 5));
    assert.equal(row.dueAt, now + interval);
    expectedRevision = row.revision;
    now += 1;
  }
  const again = store.saveReview({ entryId: 'ew-0001', result: 'again', expectedRevision, now });
  assert.equal(again.correctStreak, 0);
  assert.equal(again.dueAt, now + 600);
});

test('browser progress is isolated between separate browser storage contexts', () => {
  const first = createLocalProgressStore({ storage: makeStorage(), entries });
  const second = createLocalProgressStore({ storage: makeStorage(), entries });
  first.saveReview({ entryId: 'ew-0001', result: 'again', expectedRevision: 0, now: 1_800_000_000 });
  assert.deepEqual(second.getSnapshot(1_800_000_001).summary, { reviewed: 0, due: 0, new: 2, total: 2 });
});

test('browser clear removes only local progress and stale revisions are rejected', () => {
  const storage = makeStorage();
  const store = createLocalProgressStore({ storage, entries });
  const now = 1_800_000_000;
  store.saveReview({ entryId: 'ew-0001', result: 'remembered', expectedRevision: 0, now });
  assert.throws(() => store.saveReview({ entryId: 'ew-0001', result: 'again', expectedRevision: 0, now: now + 1 }), { code: 'LOCAL_REVISION_CONFLICT' });
  assert.deepEqual(store.clearProgress(), { deleted: 1, scope: 'browser' });
  assert.deepEqual(store.getSnapshot(now + 2).summary, { reviewed: 0, due: 0, new: 2, total: 2 });
  assert.equal(storage.data.size, 0);
});

test('browser progress rejects malformed stored state without silently replacing it', () => {
  const storage = makeStorage();
  storage.setItem('englishwords:progress:starter-v1', '{broken');
  const store = createLocalProgressStore({ storage, entries });
  assert.throws(() => store.getSnapshot(1_800_000_000), { code: 'LOCAL_STORAGE_INVALID' });
  assert.equal(storage.getItem('englishwords:progress:starter-v1'), '{broken');
});

test('browser quota and access failures become safe local storage errors', () => {
  const store = createLocalProgressStore({
    storage: {
      getItem() { return null; },
      setItem() { throw new Error('quota internals'); },
      removeItem() {},
    },
    entries,
  });
  assert.throws(
    () => store.saveReview({ entryId: 'ew-0001', result: 'again', expectedRevision: 0, now: 1_800_000_000 }),
    (error) => error.code === 'LOCAL_STORAGE_ERROR' && !error.message.includes('quota internals'),
  );
});
