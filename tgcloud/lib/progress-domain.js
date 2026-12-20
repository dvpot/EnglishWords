const SRS_INTERVALS = Object.freeze([86_400, 259_200, 604_800, 1_209_600, 2_592_000]);
const MAX_SAFE_INTEGER = Number.MAX_SAFE_INTEGER;

export class ProgressError extends Error {
  constructor(code) {
    super(code);
    this.name = 'ProgressError';
    this.code = code;
  }
}

export function nextReview(result, previousStreak, now) {
  if (result !== 'remembered' && result !== 'again') throw new ProgressError('INVALID_INPUT');
  if (!Number.isInteger(previousStreak) || previousStreak < 0 || previousStreak > 5) throw new ProgressError('INVALID_INPUT');
  if (!Number.isSafeInteger(now) || now < 0) throw new ProgressError('INVALID_INPUT');

  const correctStreak = result === 'again' ? 0 : Math.min(previousStreak + 1, 5);
  const interval = result === 'again' ? 600 : SRS_INTERVALS[correctStreak - 1];
  return { correctStreak, dueAt: now + interval };
}

export function chooseNextEntry(entries, progressRows, { now, category } = {}) {
  if (!Array.isArray(entries) || !Array.isArray(progressRows) || !Number.isSafeInteger(now) || now < 0) {
    throw new ProgressError('INVALID_INPUT');
  }

  const candidates = category === undefined ? entries : entries.filter((entry) => entry.category === category);
  const byId = new Map(progressRows.map((row) => [row.entryId, row]));
  const due = candidates
    .map((entry) => ({ entry, row: byId.get(entry.id) }))
    .filter(({ row }) => row && Number.isSafeInteger(row.dueAt) && row.dueAt <= now)
    .sort((a, b) => a.row.dueAt - b.row.dueAt || a.entry.id.localeCompare(b.entry.id));

  if (due.length > 0) {
    return { entryId: due[0].entry.id, reason: 'due', expectedRevision: due[0].row.revision };
  }

  const unseen = candidates.filter((entry) => !byId.has(entry.id)).sort((a, b) => a.id.localeCompare(b.id));
  if (unseen.length > 0) return { entryId: unseen[0].id, reason: 'new', expectedRevision: 0 };
  return null;
}

export function requireTelegramUserId(ctx) {
  const userId = ctx?.initData?.user?.id;
  if (!Number.isSafeInteger(userId) || userId <= 0) throw new ProgressError('UNAUTHORIZED');
  return userId;
}

export function validateReviewInput(input, allowedEntryIds) {
  const keys = ['entryId', 'expectedGeneration', 'expectedRevision', 'result'];
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ProgressError('INVALID_INPUT');
  if (Object.keys(input).some((key) => !keys.includes(key)) || Object.keys(input).length !== keys.length) {
    throw new ProgressError('INVALID_INPUT');
  }
  if (typeof input.entryId !== 'string' || input.entryId.length > 80 || !allowedEntryIds.has(input.entryId)) {
    throw new ProgressError('INVALID_INPUT');
  }
  if (input.result !== 'remembered' && input.result !== 'again') throw new ProgressError('INVALID_INPUT');
  for (const key of ['expectedGeneration', 'expectedRevision']) {
    if (!Number.isSafeInteger(input[key]) || input[key] < 0) throw new ProgressError('INVALID_INPUT');
  }
  return {
    entryId: input.entryId,
    result: input.result,
    expectedRevision: input.expectedRevision,
    expectedGeneration: input.expectedGeneration,
  };
}

export function validateNextInput(input, allowedCategories) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ProgressError('INVALID_INPUT');
  const keys = Object.keys(input);
  if (keys.some((key) => key !== 'category')) throw new ProgressError('INVALID_INPUT');
  if (input.category !== undefined && !allowedCategories.has(input.category)) throw new ProgressError('INVALID_INPUT');
  return input.category === undefined ? {} : { category: input.category };
}

export function validateDeleteInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ProgressError('INVALID_INPUT');
  const keys = Object.keys(input);
  if (keys.some((key) => key !== 'expectedGeneration' && key !== 'retryCleanupOnly') || !keys.includes('expectedGeneration')) {
    throw new ProgressError('INVALID_INPUT');
  }
  if (!Number.isSafeInteger(input.expectedGeneration) || input.expectedGeneration < 0) throw new ProgressError('INVALID_INPUT');
  if (input.retryCleanupOnly !== undefined && typeof input.retryCleanupOnly !== 'boolean') throw new ProgressError('INVALID_INPUT');
  return { expectedGeneration: input.expectedGeneration, retryCleanupOnly: input.retryCleanupOnly === true };
}
