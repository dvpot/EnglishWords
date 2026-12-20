import assert from 'node:assert/strict';
import test from 'node:test';
import * as progressApi from '../tgcloud/lib/progress-api.js';
import * as endpointWrapper from '../tgcloud/lib/endpoint-wrapper.js';
import { ProgressError } from '../tgcloud/lib/progress-domain.js';

const entries = [
  { id: 'ew-0001', category: 'basics' },
  { id: 'ew-0002', category: 'food' },
];

function makeApi(overrides = {}) {
  const calls = [];
  const store = {
    async getSnapshot(userId, now) {
      calls.push(['getSnapshot', userId, now]);
      return { generation: 4, entries: [] };
    },
    async saveReview(input) { calls.push(['saveReview', input]); return { ...input, revision: 1 }; },
    async clearProgress(input) { calls.push(['clearProgress', input]); return { generation: 5, deleted: 2, alreadyApplied: false }; },
    ...overrides.store,
  };
  return { api: progressApi.createProgressApi({ store, entries, now: () => 1_800_000_000 }), calls };
}

test('progress API takes identity from verified Telegram context and returns a summary', async () => {
  const { api, calls } = makeApi({ store: { async getSnapshot(userId, now) {
    calls.push(['getSnapshot', userId, now]);
    return { generation: 4, entries: [{ entryId: 'ew-0001', dueAt: now, revision: 1, correctStreak: 1, reviewCount: 1, againCount: 0 }] };
  } } });

  const result = await api.getProgress({}, { initData: { user: { id: 42 } } });
  assert.deepEqual(calls[0], ['getSnapshot', 42, 1_800_000_000]);
  assert.equal(result.generation, 4);
  assert.deepEqual(result.summary, { reviewed: 1, due: 1, new: 1, total: 2 });
  assert.equal(result.entries[0].entryId, 'ew-0001');
  await assert.rejects(api.getProgress({ userId: 99 }, { initData: { user: { id: 42 } } }), { code: 'INVALID_INPUT' });
  await assert.rejects(api.getProgress({}, { initData: { user: null } }), { code: 'UNAUTHORIZED' });
});

test('next-card and review inputs validate catalog identifiers and carry revision plus generation', async () => {
  const { api, calls } = makeApi({ store: {
    async getSnapshot(userId, now) {
      calls.push(['getSnapshot', userId, now]);
      return { generation: 4, entries: [{ entryId: 'ew-0001', dueAt: now + 100, revision: 2, correctStreak: 2, reviewCount: 2, againCount: 0 }] };
    },
  } });

  assert.deepEqual(await api.getNextEntry({ category: 'food' }, { initData: { user: { id: 42 } } }), {
    entryId: 'ew-0002', reason: 'new', expectedRevision: 0, generation: 4,
  });
  const saved = await api.saveReview({ entryId: 'ew-0001', result: 'again', expectedRevision: 2, expectedGeneration: 4 }, { initData: { user: { id: 42 } } });
  assert.equal(saved.userId, undefined);
  assert.equal(calls[1][1].expectedGeneration, 4);
  assert.equal(calls[1][1].userId, 42);
  await assert.rejects(api.getNextEntry({ category: 'unknown' }, { initData: { user: { id: 42 } } }), { code: 'INVALID_INPUT' });
  await assert.rejects(api.saveReview({ entryId: 'ew-9999', result: 'again', expectedRevision: 0, expectedGeneration: 4 }, { initData: { user: { id: 42 } } }), { code: 'INVALID_INPUT' });
});

test('delete-progress requires the observed generation and can retry cleanup without rebinding it', async () => {
  const { api, calls } = makeApi();
  assert.deepEqual(await api.deleteProgress({ expectedGeneration: 4, retryCleanupOnly: true }, { initData: { user: { id: 42 } } }), {
    generation: 5,
    deleted: 2,
    alreadyApplied: false,
  });
  assert.deepEqual(calls[0], ['clearProgress', { userId: 42, expectedGeneration: 4, retryCleanupOnly: true, now: 1_800_000_000 }]);
  await assert.rejects(api.deleteProgress({}, { initData: { user: { id: 42 } } }), { code: 'INVALID_INPUT' });
  await assert.rejects(api.deleteProgress({ expectedGeneration: 4, userId: 99 }, { initData: { user: { id: 42 } } }), { code: 'INVALID_INPUT' });
  await assert.rejects(api.deleteProgress({ expectedGeneration: 4, retryCleanupOnly: 'yes' }, { initData: { user: { id: 42 } } }), { code: 'INVALID_INPUT' });
});

test('endpoint wrapper exposes stable domain errors and leaves unexpected failures internal', async () => {
  class TestEndpointError extends Error {
    constructor(message, parameters) {
      super(message);
      this.parameters = parameters;
    }
  }
  const handler = endpointWrapper.createEndpointHandler({
    run: async (input) => {
      if (input.expected) throw new ProgressError('REVISION_CONFLICT');
      if (input.cleanup) throw new ProgressError('CLEANUP_PENDING');
      throw new Error('storage detail must not become a client error');
    },
  }, 'run', TestEndpointError);

  await assert.rejects(handler({ expected: true }, {}), (error) => error instanceof TestEndpointError && error.parameters.code === 'REVISION_CONFLICT');
  await assert.rejects(handler({ cleanup: true }, {}), (error) => error instanceof TestEndpointError && error.parameters.code === 'CLEANUP_PENDING');
  await assert.rejects(handler({}, {}), /storage detail must not become a client error/);
});
