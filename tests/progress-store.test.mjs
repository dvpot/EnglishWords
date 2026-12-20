import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import * as progressStore from '../tgcloud/lib/progress-store.js';

const SCHEMA = `
  CREATE TABLE progress_generations (
    user_id INTEGER PRIMARY KEY,
    generation INTEGER NOT NULL CHECK (generation >= 0),
    updated_at INTEGER NOT NULL CHECK (updated_at >= 0)
  );
  CREATE TABLE user_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    entry_id TEXT NOT NULL,
    generation INTEGER NOT NULL CHECK (generation >= 0),
    correct_streak INTEGER NOT NULL CHECK (correct_streak BETWEEN 0 AND 5),
    review_count INTEGER NOT NULL CHECK (review_count >= 1),
    again_count INTEGER NOT NULL CHECK (again_count >= 0 AND again_count <= review_count),
    last_result TEXT CHECK (last_result IS NULL OR last_result IN ('remembered', 'again')),
    last_reviewed_at INTEGER NOT NULL CHECK (last_reviewed_at >= 0),
    due_at INTEGER NOT NULL CHECK (due_at >= 0),
    revision INTEGER NOT NULL CHECK (revision >= 1),
    created_at INTEGER NOT NULL CHECK (created_at >= 0),
    updated_at INTEGER NOT NULL CHECK (updated_at >= 0),
    UNIQUE (user_id, entry_id)
  );`;

function setupDatabase() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(SCHEMA);
  const adapter = {
    async run(query, params = {}) {
      const statement = sqlite.prepare(query);
      if (/\bRETURNING\b/i.test(query)) return { rows: statement.all(params), rowsAffected: 0 };
      const result = statement.run(params);
      return { rows: [], rowsAffected: Number(result.changes) };
    },
    async get(query, params = {}) {
      return sqlite.prepare(query).get(params) ?? null;
    },
    async all(query, params = {}) {
      return sqlite.prepare(query).all(params);
    },
    close() { sqlite.close(); },
  };
  return adapter;
}

test('concurrent first ratings accept one revision-zero insert and reject the duplicate', async () => {
  const db = setupDatabase();
  try {
    const store = progressStore.createProgressStore(db);
    const request = { userId: 42, entryId: 'ew-0001', result: 'remembered', expectedRevision: 0, expectedGeneration: 0, now: 1_800_000_000 };
    const outcomes = await Promise.allSettled([store.saveReview(request), store.saveReview(request)]);

    assert.equal(outcomes.filter((outcome) => outcome.status === 'fulfilled').length, 1);
    assert.equal(outcomes.filter((outcome) => outcome.status === 'rejected' && outcome.reason.code === 'REVISION_CONFLICT').length, 1);
    const snapshot = await store.getSnapshot(42, request.now);
    assert.equal(snapshot.entries.length, 1);
    assert.equal(snapshot.entries[0].revision, 1);
    assert.equal(snapshot.entries[0].reviewCount, 1);
  } finally {
    db.close();
  }
});

test('a non-zero expected revision cannot insert an absent progress row', async () => {
  const db = setupDatabase();
  try {
    const store = progressStore.createProgressStore(db);
    await assert.rejects(
      store.saveReview({ userId: 42, entryId: 'ew-0001', result: 'remembered', expectedRevision: 1, expectedGeneration: 0, now: 1_800_000_000 }),
      { code: 'REVISION_CONFLICT' },
    );
    assert.deepEqual((await store.getSnapshot(42, 1_800_000_000)).entries, []);
  } finally {
    db.close();
  }
});

test('concurrent writes with the same revision increment the counters once', async () => {
  const db = setupDatabase();
  try {
    const store = progressStore.createProgressStore(db);
    const base = { userId: 42, entryId: 'ew-0001', result: 'remembered', expectedRevision: 0, expectedGeneration: 0, now: 1_800_000_000 };
    await store.saveReview(base);
    const competing = { ...base, expectedRevision: 1, now: base.now + 10 };
    const outcomes = await Promise.allSettled([store.saveReview(competing), store.saveReview(competing)]);

    assert.equal(outcomes.filter((outcome) => outcome.status === 'fulfilled').length, 1);
    assert.equal(outcomes.filter((outcome) => outcome.status === 'rejected' && outcome.reason.code === 'REVISION_CONFLICT').length, 1);
    const snapshot = await store.getSnapshot(42, base.now + 10);
    assert.equal(snapshot.entries[0].revision, 2);
    assert.equal(snapshot.entries[0].reviewCount, 2);
    assert.equal(snapshot.entries[0].correctStreak, 2);
  } finally {
    db.close();
  }
});

test('SQLite schedule follows every approved SRS v1 interval and resets the remembered streak', async () => {
  const db = setupDatabase();
  try {
    const store = progressStore.createProgressStore(db);
    const intervals = [86_400, 259_200, 604_800, 1_209_600, 2_592_000, 2_592_000];
    let revision = 0;
    let now = 1_800_000_000;
    for (const [index, interval] of intervals.entries()) {
      const row = await store.saveReview({ userId: 42, entryId: 'ew-0001', result: 'remembered', expectedRevision: revision, expectedGeneration: 0, now });
      revision = row.revision;
      assert.equal(row.correctStreak, Math.min(index + 1, 5));
      assert.equal(row.dueAt, now + interval);
      now += 10;
    }
    const again = await store.saveReview({ userId: 42, entryId: 'ew-0001', result: 'again', expectedRevision: revision, expectedGeneration: 0, now });
    assert.equal(again.correctStreak, 0);
    assert.equal(again.dueAt, now + 600);
    const remembered = await store.saveReview({ userId: 42, entryId: 'ew-0001', result: 'remembered', expectedRevision: again.revision, expectedGeneration: 0, now: now + 10 });
    assert.equal(remembered.correctStreak, 1);
    assert.equal(remembered.dueAt, now + 10 + 86_400);
  } finally {
    db.close();
  }
});

test('clear requires an expected generation and a delayed replay cannot clear progress created afterward', async () => {
  const db = setupDatabase();
  try {
    const store = progressStore.createProgressStore(db);
    const now = 1_800_000_000;
    await store.saveReview({ userId: 42, entryId: 'ew-0001', result: 'remembered', expectedRevision: 0, expectedGeneration: 0, now });
    const clearResult = await store.clearProgress({ userId: 42, expectedGeneration: 0, now: now + 1 });
    assert.deepEqual(clearResult, { generation: 1, deleted: 1, alreadyApplied: false });
    assert.deepEqual((await store.getSnapshot(42, now + 1)).entries, []);

    await store.saveReview({ userId: 42, entryId: 'ew-0001', result: 'again', expectedRevision: 0, expectedGeneration: 1, now: now + 2 });
    const delayedReplay = await store.clearProgress({ userId: 42, expectedGeneration: 0, now: now + 3 });
    assert.deepEqual(delayedReplay, { generation: 1, deleted: 0, alreadyApplied: true });

    const snapshot = await store.getSnapshot(42, now + 3);
    assert.equal(snapshot.generation, 1);
    assert.equal(snapshot.entries.length, 1);
    assert.equal(snapshot.entries[0].lastResult, 'again');
    assert.equal(snapshot.entries[0].revision, 1);
    await assert.rejects(
      store.saveReview({ userId: 42, entryId: 'ew-0002', result: 'remembered', expectedRevision: 0, expectedGeneration: 0, now: now + 3 }),
      { code: 'REVISION_CONFLICT' },
    );

    assert.deepEqual(await store.clearProgress({ userId: 42, expectedGeneration: 0, now: now + 4 }), {
      generation: 1,
      deleted: 0,
      alreadyApplied: true,
    });
    const deliberateSecondClear = await store.clearProgress({ userId: 42, expectedGeneration: 1, now: now + 5 });
    assert.deepEqual(deliberateSecondClear, { generation: 2, deleted: 1, alreadyApplied: false });
    assert.deepEqual((await store.getSnapshot(42, now + 5)).entries, []);
    await assert.rejects(store.clearProgress({ userId: 42, expectedGeneration: 0, now: now + 6 }), { code: 'GENERATION_CONFLICT' });
  } finally {
    db.close();
  }
});

test('concurrent deletes with the same expected generation coalesce without advancing twice', async () => {
  const db = setupDatabase();
  try {
    const store = progressStore.createProgressStore(db);
    const now = 1_800_000_000;
    await store.saveReview({ userId: 42, entryId: 'ew-0001', result: 'remembered', expectedRevision: 0, expectedGeneration: 0, now });
    const input = { userId: 42, expectedGeneration: 0, now: now + 1 };
    const results = await Promise.all([store.clearProgress(input), store.clearProgress(input)]);
    assert.deepEqual(results.map((result) => result.generation), [1, 1]);
    assert.equal(results.filter((result) => result.alreadyApplied).length, 1);
    assert.deepEqual((await store.getSnapshot(42, now + 1)).entries, []);
  } finally {
    db.close();
  }
});

test('cleanup failure is recoverable by replaying the same expected generation without deleting new rows', async () => {
  const sqliteAdapter = setupDatabase();
  let failCleanup = true;
  const db = {
    ...sqliteAdapter,
    async run(query, params = {}) {
      if (/^\s*DELETE FROM user_progress\b/i.test(query) && failCleanup) {
        failCleanup = false;
        throw new Error('simulated cleanup outage');
      }
      return sqliteAdapter.run(query, params);
    },
  };

  try {
    const store = progressStore.createProgressStore(db);
    const now = 1_800_000_000;
    await store.saveReview({ userId: 42, entryId: 'ew-0001', result: 'remembered', expectedRevision: 0, expectedGeneration: 0, now });
    await assert.rejects(
      store.clearProgress({ userId: 42, expectedGeneration: 0, now: now + 1 }),
      { code: 'CLEANUP_PENDING' },
    );

    const fenced = await store.getSnapshot(42, now + 1);
    assert.equal(fenced.generation, 1);
    assert.deepEqual(fenced.entries, []);
    await store.saveReview({ userId: 42, entryId: 'ew-0002', result: 'again', expectedRevision: 0, expectedGeneration: 1, now: now + 2 });
    assert.deepEqual(await store.clearProgress({ userId: 42, expectedGeneration: 0, retryCleanupOnly: true, now: now + 3 }), {
      generation: 1,
      deleted: 1,
      alreadyApplied: true,
    });

    const snapshot = await store.getSnapshot(42, now + 3);
    assert.equal(snapshot.generation, 1);
    assert.deepEqual(snapshot.entries.map((row) => row.entryId), ['ew-0002']);
  } finally {
    sqliteAdapter.close();
  }
});

test('cleanup-only retry never starts a new delete when its expected generation is still current', async () => {
  const db = setupDatabase();
  try {
    const store = progressStore.createProgressStore(db);
    const now = 1_800_000_000;
    await store.saveReview({ userId: 42, entryId: 'ew-0001', result: 'remembered', expectedRevision: 0, expectedGeneration: 0, now });
    await assert.rejects(
      store.clearProgress({ userId: 42, expectedGeneration: 0, retryCleanupOnly: true, now: now + 1 }),
      { code: 'GENERATION_CONFLICT' },
    );
    const snapshot = await store.getSnapshot(42, now + 1);
    assert.equal(snapshot.generation, 0);
    assert.equal(snapshot.entries.length, 1);
  } finally {
    db.close();
  }
});

test('cleanup-only retry accepts a later generation but removes only rows below it', async () => {
  const db = setupDatabase();
  try {
    const store = progressStore.createProgressStore(db);
    const now = 1_800_000_000;
    await store.saveReview({ userId: 42, entryId: 'ew-0001', result: 'remembered', expectedRevision: 0, expectedGeneration: 0, now });
    await store.clearProgress({ userId: 42, expectedGeneration: 0, now: now + 1 });
    await store.saveReview({ userId: 42, entryId: 'ew-0002', result: 'again', expectedRevision: 0, expectedGeneration: 1, now: now + 2 });
    await store.clearProgress({ userId: 42, expectedGeneration: 1, now: now + 3 });
    await store.saveReview({ userId: 42, entryId: 'ew-0003', result: 'remembered', expectedRevision: 0, expectedGeneration: 2, now: now + 4 });

    const retry = await store.clearProgress({ userId: 42, expectedGeneration: 0, retryCleanupOnly: true, now: now + 5 });
    assert.deepEqual(retry, { generation: 2, deleted: 0, alreadyApplied: true });
    const snapshot = await store.getSnapshot(42, now + 5);
    assert.equal(snapshot.generation, 2);
    assert.deepEqual(snapshot.entries.map((row) => row.entryId), ['ew-0003']);
  } finally {
    db.close();
  }
});

test('cleanup after the generation bump preserves a rating created in the new generation', async () => {
  const sqliteAdapter = setupDatabase();
  let reachedCleanup;
  let continueCleanup;
  const cleanupReached = new Promise((resolve) => { reachedCleanup = resolve; });
  const cleanupGate = new Promise((resolve) => { continueCleanup = resolve; });
  const db = {
    ...sqliteAdapter,
    async run(query, params = {}) {
      if (/^\s*DELETE FROM user_progress\b/i.test(query)) {
        reachedCleanup();
        await cleanupGate;
      }
      return sqliteAdapter.run(query, params);
    },
  };

  try {
    const store = progressStore.createProgressStore(db);
    const now = 1_800_000_000;
    await store.saveReview({ userId: 42, entryId: 'ew-0001', result: 'remembered', expectedRevision: 0, expectedGeneration: 0, now });
    const clearing = store.clearProgress({ userId: 42, expectedGeneration: 0, now: now + 1 });
    await cleanupReached;
    await assert.rejects(
      store.saveReview({ userId: 42, entryId: 'ew-0002', result: 'remembered', expectedRevision: 0, expectedGeneration: 0, now: now + 2 }),
      { code: 'REVISION_CONFLICT' },
    );
    await store.saveReview({ userId: 42, entryId: 'ew-0001', result: 'again', expectedRevision: 0, expectedGeneration: 1, now: now + 2 });
    continueCleanup();
    await clearing;

    const snapshot = await store.getSnapshot(42, now + 2);
    assert.equal(snapshot.generation, 1);
    assert.equal(snapshot.entries.length, 1);
    assert.equal(snapshot.entries[0].lastResult, 'again');
    assert.equal(snapshot.entries[0].revision, 1);
    assert.equal(snapshot.entries[0].reviewCount, 1);
    assert.equal(snapshot.entries[0].againCount, 1);
    assert.deepEqual(await store.clearProgress({ userId: 42, expectedGeneration: 1, now: now + 4 }), { generation: 2, deleted: 1, alreadyApplied: false });
    assert.deepEqual((await store.getSnapshot(42, now + 4)).entries, []);
  } finally {
    continueCleanup();
    sqliteAdapter.close();
  }
});

test('progress data is isolated by Telegram user id', async () => {
  const db = setupDatabase();
  try {
    const store = progressStore.createProgressStore(db);
    const now = 1_800_000_000;
    await store.saveReview({ userId: 42, entryId: 'ew-0001', result: 'remembered', expectedRevision: 0, expectedGeneration: 0, now });
    await store.saveReview({ userId: 43, entryId: 'ew-0001', result: 'again', expectedRevision: 0, expectedGeneration: 0, now });

    const first = await store.getSnapshot(42, now);
    const second = await store.getSnapshot(43, now);
    assert.equal(first.entries[0].lastResult, 'remembered');
    assert.equal(second.entries[0].lastResult, 'again');
    assert.deepEqual(await store.getSnapshot(44, now), { generation: 0, entries: [] });
  } finally {
    db.close();
  }
});
