export const PENDING_DELETE_STORAGE_KEY = 'englishwords:pending-telegram-delete:v1';

export class PendingDeleteError extends Error {
  constructor(code) {
    super(code);
    this.name = 'PendingDeleteError';
    this.code = code;
  }
}

function requireStorage(storage) {
  if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function' || typeof storage.removeItem !== 'function') {
    throw new PendingDeleteError('PENDING_DELETE_STORAGE');
  }
}

export function readPendingDeleteExpectedGeneration(storage) {
  requireStorage(storage);
  let value;
  try {
    value = storage.getItem(PENDING_DELETE_STORAGE_KEY);
  } catch {
    throw new PendingDeleteError('PENDING_DELETE_STORAGE');
  }
  if (value === null) return null;
  try {
    const parsed = JSON.parse(value);
    if (parsed?.version !== 1 || !Number.isSafeInteger(parsed.expectedGeneration) || parsed.expectedGeneration < 0) {
      throw new PendingDeleteError('PENDING_DELETE_INVALID');
    }
    return parsed.expectedGeneration;
  } catch (error) {
    if (error instanceof PendingDeleteError) throw error;
    throw new PendingDeleteError('PENDING_DELETE_INVALID');
  }
}

export function writePendingDelete(storage, expectedGeneration) {
  requireStorage(storage);
  if (!Number.isSafeInteger(expectedGeneration) || expectedGeneration < 0) throw new PendingDeleteError('PENDING_DELETE_INVALID');
  try {
    storage.setItem(PENDING_DELETE_STORAGE_KEY, JSON.stringify({ version: 1, expectedGeneration }));
  } catch {
    throw new PendingDeleteError('PENDING_DELETE_STORAGE');
  }
}

export function clearPendingDelete(storage) {
  requireStorage(storage);
  try {
    storage.removeItem(PENDING_DELETE_STORAGE_KEY);
  } catch {
    throw new PendingDeleteError('PENDING_DELETE_STORAGE');
  }
}
