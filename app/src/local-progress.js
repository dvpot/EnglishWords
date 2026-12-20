export const BROWSER_PROGRESS_STORAGE_KEY = 'englishwords:progress:starter-v1';

const STORAGE_VERSION = 1;
const SRS_INTERVALS = Object.freeze([86_400, 259_200, 604_800, 1_209_600, 2_592_000]);

export class LocalProgressError extends Error {
  constructor(code) {
    super(code);
    this.name = 'LocalProgressError';
    this.code = code;
  }
}

function assertNow(now) {
  if (!Number.isSafeInteger(now) || now < 0) throw new LocalProgressError('LOCAL_INVALID_INPUT');
}

function assertStoredRow(entryId, row) {
  if (!row || typeof row !== 'object' || Array.isArray(row) || row.entryId !== entryId) return false;
  return Number.isSafeInteger(row.correctStreak)
    && row.correctStreak >= 0
    && row.correctStreak <= 5
    && Number.isSafeInteger(row.reviewCount)
    && row.reviewCount >= 1
    && Number.isSafeInteger(row.againCount)
    && row.againCount >= 0
    && row.againCount <= row.reviewCount
    && (row.lastResult === 'remembered' || row.lastResult === 'again')
    && Number.isSafeInteger(row.lastReviewedAt)
    && row.lastReviewedAt >= 0
    && Number.isSafeInteger(row.dueAt)
    && row.dueAt >= 0
    && Number.isSafeInteger(row.revision)
    && row.revision >= 1;
}

export function createLocalProgressStore({ storage, entries }) {
  if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function' || typeof storage.removeItem !== 'function') {
    throw new TypeError('Browser storage is required');
  }
  if (!Array.isArray(entries) || entries.some((entry) => typeof entry?.id !== 'string' || typeof entry?.category !== 'string')) {
    throw new TypeError('Catalog entries are required');
  }

  const byId = new Map(entries.map((entry) => [entry.id, entry]));

  function readState() {
    let raw;
    try {
      raw = storage.getItem(BROWSER_PROGRESS_STORAGE_KEY);
    } catch {
      throw new LocalProgressError('LOCAL_STORAGE_ERROR');
    }
    if (raw === null) return { version: STORAGE_VERSION, entries: {} };

    let state;
    try {
      state = JSON.parse(raw);
    } catch {
      throw new LocalProgressError('LOCAL_STORAGE_INVALID');
    }
    if (!state || typeof state !== 'object' || Array.isArray(state)
      || state.version !== STORAGE_VERSION
      || !state.entries || typeof state.entries !== 'object' || Array.isArray(state.entries)) {
      throw new LocalProgressError('LOCAL_STORAGE_INVALID');
    }
    for (const [entryId, row] of Object.entries(state.entries)) {
      if (!byId.has(entryId) || !assertStoredRow(entryId, row)) throw new LocalProgressError('LOCAL_STORAGE_INVALID');
    }
    return state;
  }

  function writeState(state) {
    try {
      storage.setItem(BROWSER_PROGRESS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      throw new LocalProgressError('LOCAL_STORAGE_ERROR');
    }
  }

  function getSnapshot(now) {
    assertNow(now);
    const state = readState();
    const progressRows = Object.values(state.entries);
    return {
      entries: progressRows,
      summary: {
        reviewed: progressRows.length,
        due: progressRows.filter((row) => row.dueAt <= now).length,
        new: Math.max(0, entries.length - progressRows.length),
        total: entries.length,
      },
    };
  }

  function getNextEntry(now, category) {
    assertNow(now);
    if (category !== undefined && !entries.some((entry) => entry.category === category)) {
      throw new LocalProgressError('LOCAL_INVALID_INPUT');
    }
    const state = readState();
    const candidates = category === undefined ? entries : entries.filter((entry) => entry.category === category);
    const due = candidates
      .map((entry) => ({ entry, row: state.entries[entry.id] }))
      .filter(({ row }) => row && row.dueAt <= now)
      .sort((a, b) => a.row.dueAt - b.row.dueAt || a.entry.id.localeCompare(b.entry.id));
    if (due.length > 0) {
      return { entryId: due[0].entry.id, reason: 'due', expectedRevision: due[0].row.revision };
    }

    const unseen = candidates.filter((entry) => !state.entries[entry.id]).sort((a, b) => a.id.localeCompare(b.id));
    if (unseen.length > 0) return { entryId: unseen[0].id, reason: 'new', expectedRevision: 0 };
    const nextDueAt = candidates
      .map((entry) => state.entries[entry.id]?.dueAt)
      .filter((dueAt) => Number.isSafeInteger(dueAt) && dueAt > now)
      .reduce((soonest, dueAt) => Math.min(soonest, dueAt), Number.POSITIVE_INFINITY);
    return { entryId: null, reason: 'waiting', nextDueAt: Number.isFinite(nextDueAt) ? nextDueAt : null };
  }

  function saveReview({ entryId, result, expectedRevision, now }) {
    assertNow(now);
    if (!byId.has(entryId) || (result !== 'remembered' && result !== 'again')
      || !Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
      throw new LocalProgressError('LOCAL_INVALID_INPUT');
    }
    const state = readState();
    const existing = state.entries[entryId];
    const currentRevision = existing?.revision ?? 0;
    if (currentRevision !== expectedRevision) throw new LocalProgressError('LOCAL_REVISION_CONFLICT');

    const correctStreak = result === 'again' ? 0 : Math.min((existing?.correctStreak ?? 0) + 1, 5);
    const interval = result === 'again' ? 600 : SRS_INTERVALS[correctStreak - 1];
    const row = {
      entryId,
      correctStreak,
      reviewCount: (existing?.reviewCount ?? 0) + 1,
      againCount: (existing?.againCount ?? 0) + (result === 'again' ? 1 : 0),
      lastResult: result,
      lastReviewedAt: now,
      dueAt: now + interval,
      revision: currentRevision + 1,
    };
    state.entries[entryId] = row;
    writeState(state);
    return row;
  }

  function clearProgress() {
    let existed;
    try {
      existed = storage.getItem(BROWSER_PROGRESS_STORAGE_KEY) !== null;
      storage.removeItem(BROWSER_PROGRESS_STORAGE_KEY);
    } catch {
      throw new LocalProgressError('LOCAL_STORAGE_ERROR');
    }
    return { deleted: existed ? 1 : 0, scope: 'browser' };
  }

  return Object.freeze({ getSnapshot, getNextEntry, saveReview, clearProgress });
}
