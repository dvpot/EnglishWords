import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearPendingDelete,
  readPendingDeleteExpectedGeneration,
  writePendingDelete,
} from '../app/src/pending-delete.js';

function makeStorage(initial) {
  const data = new Map(initial ? [['englishwords:pending-telegram-delete:v1', initial]] : []);
  return {
    getItem(key) { return data.get(key) ?? null; },
    setItem(key, value) { data.set(key, String(value)); },
    removeItem(key) { data.delete(key); },
    data,
  };
}

test('pending delete generation survives app recreation and does not track currentGeneration', () => {
  const storage = makeStorage();
  writePendingDelete(storage, 7);
  const currentGeneration = 9;
  const afterReload = readPendingDeleteExpectedGeneration(storage);
  assert.equal(afterReload, 7);
  assert.notEqual(afterReload, currentGeneration);
});

test('pending delete marker can be cleared after confirmed completion', () => {
  const storage = makeStorage();
  writePendingDelete(storage, 3);
  clearPendingDelete(storage);
  assert.equal(readPendingDeleteExpectedGeneration(storage), null);
});

test('malformed pending delete marker is preserved and reported instead of rebound', () => {
  const marker = '{broken';
  const storage = makeStorage(marker);
  assert.throws(() => readPendingDeleteExpectedGeneration(storage), { code: 'PENDING_DELETE_INVALID' });
  assert.equal(storage.getItem('englishwords:pending-telegram-delete:v1'), marker);
});

test('pending delete storage access failures use a stable safe error', () => {
  const storage = {
    getItem() { throw new Error('storage detail'); },
    setItem() { throw new Error('storage detail'); },
    removeItem() { throw new Error('storage detail'); },
  };
  assert.throws(() => readPendingDeleteExpectedGeneration(storage), { code: 'PENDING_DELETE_STORAGE' });
  assert.throws(() => writePendingDelete(storage, 1), { code: 'PENDING_DELETE_STORAGE' });
  assert.throws(() => clearPendingDelete(storage), { code: 'PENDING_DELETE_STORAGE' });
});
