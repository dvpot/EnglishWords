import { chooseNextEntry, ProgressError, requireTelegramUserId, validateDeleteInput, validateNextInput, validateReviewInput } from './progress-domain.js';

function validateEmptyInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length !== 0) {
    throw new ProgressError('INVALID_INPUT');
  }
}

function publicProgress(row) {
  return {
    entryId: row.entryId,
    generation: row.generation,
    correctStreak: row.correctStreak,
    reviewCount: row.reviewCount,
    againCount: row.againCount,
    lastResult: row.lastResult,
    lastReviewedAt: row.lastReviewedAt,
    dueAt: row.dueAt,
    revision: row.revision,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function createProgressApi({ store, entries, now = () => Math.floor(Date.now() / 1000) }) {
  if (!store || !Array.isArray(entries) || typeof now !== 'function') throw new TypeError('Progress API dependencies are required');
  const entryIds = new Set(entries.map((entry) => entry.id));
  const categories = new Set(entries.map((entry) => entry.category));

  async function getProgress(input, ctx) {
    validateEmptyInput(input);
    const userId = requireTelegramUserId(ctx);
    const currentTime = now();
    const snapshot = await store.getSnapshot(userId, currentTime);
    const entriesForUser = snapshot.entries.map(publicProgress);
    return {
      generation: snapshot.generation,
      summary: {
        reviewed: entriesForUser.length,
        due: entriesForUser.filter((entry) => entry.dueAt <= currentTime).length,
        new: Math.max(0, entries.length - entriesForUser.length),
        total: entries.length,
      },
      entries: entriesForUser,
    };
  }

  async function getNextEntry(input, ctx) {
    const options = validateNextInput(input, categories);
    const userId = requireTelegramUserId(ctx);
    const currentTime = now();
    const snapshot = await store.getSnapshot(userId, currentTime);
    const next = chooseNextEntry(entries, snapshot.entries, { now: currentTime, ...options });
    if (next) return { ...next, generation: snapshot.generation };
    const futureDueAt = snapshot.entries
      .filter((row) => row.dueAt > currentTime && (!options.category || entries.some((entry) => entry.id === row.entryId && entry.category === options.category)))
      .reduce((soonest, row) => Math.min(soonest, row.dueAt), Number.POSITIVE_INFINITY);
    return {
      entryId: null,
      reason: 'waiting',
      generation: snapshot.generation,
      nextDueAt: Number.isFinite(futureDueAt) ? futureDueAt : null,
    };
  }

  async function saveReview(input, ctx) {
    const request = validateReviewInput(input, entryIds);
    const userId = requireTelegramUserId(ctx);
    const row = await store.saveReview({ ...request, userId, now: now() });
    return publicProgress(row);
  }

  async function deleteProgress(input, ctx) {
    const { expectedGeneration, retryCleanupOnly } = validateDeleteInput(input);
    const userId = requireTelegramUserId(ctx);
    return store.clearProgress({ userId, expectedGeneration, retryCleanupOnly, now: now() });
  }

  return Object.freeze({ getProgress, getNextEntry, saveReview, deleteProgress });
}
