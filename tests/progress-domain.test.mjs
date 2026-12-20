import assert from 'node:assert/strict';
import test from 'node:test';
import * as progress from '../tgcloud/lib/progress-domain.js';

test('SRS v1 calculates each approved interval and clamps the remembered streak', () => {
  const now = 1_800_000_000;
  const cases = [
    ['again', 4, { correctStreak: 0, dueAt: now + 600 }],
    ['remembered', 0, { correctStreak: 1, dueAt: now + 86_400 }],
    ['remembered', 1, { correctStreak: 2, dueAt: now + 259_200 }],
    ['remembered', 2, { correctStreak: 3, dueAt: now + 604_800 }],
    ['remembered', 3, { correctStreak: 4, dueAt: now + 1_209_600 }],
    ['remembered', 4, { correctStreak: 5, dueAt: now + 2_592_000 }],
    ['remembered', 5, { correctStreak: 5, dueAt: now + 2_592_000 }],
  ];

  for (const [result, streak, expected] of cases) {
    assert.deepEqual(progress.nextReview(result, streak, now), expected);
  }
});

test('next-entry selection prefers the earliest due item, then the first unseen item', () => {
  const entries = [
    { id: 'ew-0001', category: 'basics' },
    { id: 'ew-0002', category: 'basics' },
    { id: 'ew-0003', category: 'food' },
  ];
  const progressRows = [
    { entryId: 'ew-0001', dueAt: 1_800_000_020, revision: 1 },
    { entryId: 'ew-0002', dueAt: 1_800_000_010, revision: 2 },
  ];

  assert.deepEqual(progress.chooseNextEntry(entries, progressRows, { now: 1_800_000_030 }), {
    entryId: 'ew-0002', reason: 'due', expectedRevision: 2,
  });
  assert.deepEqual(progress.chooseNextEntry(entries, progressRows, { now: 1_800_000_005 }), {
    entryId: 'ew-0003', reason: 'new', expectedRevision: 0,
  });
  assert.equal(progress.chooseNextEntry(entries, progressRows, { now: 1_800_000_005, category: 'food' })?.entryId, 'ew-0003');
});

test('endpoint identity and review input validation reject caller-supplied identity and invalid revisions', () => {
  assert.equal(progress.requireTelegramUserId({ initData: { user: { id: 42 } } }), 42);
  assert.throws(() => progress.requireTelegramUserId({ initData: { user: null } }), { code: 'UNAUTHORIZED' });
  assert.throws(() => progress.validateReviewInput({ entryId: 'unknown', result: 'remembered', expectedRevision: 0, expectedGeneration: 0 }, new Set(['ew-0001'])), { code: 'INVALID_INPUT' });
  assert.throws(() => progress.validateReviewInput({ userId: 42, entryId: 'ew-0001', result: 'remembered', expectedRevision: 0, expectedGeneration: 0 }, new Set(['ew-0001'])), { code: 'INVALID_INPUT' });
  assert.equal(progress.validateReviewInput({ entryId: 'ew-0001', result: 'remembered', expectedRevision: 0, expectedGeneration: 2 }, new Set(['ew-0001'])).expectedGeneration, 2);
});
