import assert from 'node:assert/strict';
import test from 'node:test';

const lifecycle = await import('../scripts/animation-pilot-v2-status.mjs').catch(() => null);

test('animation v2 manifest generation preserves a superseded animation candidate', () => {
  assert.equal(typeof lifecycle?.resolveGeneratedEntryStatus, 'function', 'v2 generation must expose the status-preservation rule');
  assert.deepEqual(lifecycle.resolveGeneratedEntryStatus(
    { status: 'superseded-candidate', reason: 'The newer approved poster does not match the prototype.' },
    { status: 'candidate-animation', reason: 'Generated storyboard contains motion.' },
  ), {
    status: 'superseded-candidate',
    reason: 'The newer approved poster does not match the prototype.',
    preservePrevious: true,
  });
});

test('animation v2 manifest generation preserves a superseded static-only decision', () => {
  assert.equal(typeof lifecycle?.resolveGeneratedEntryStatus, 'function', 'v2 generation must expose the status-preservation rule');
  assert.deepEqual(lifecycle.resolveGeneratedEntryStatus(
    { status: 'superseded-static-candidate', reason: 'A newer approved static illustration replaced this draft.' },
    { status: 'candidate-static-only', reason: 'Generated storyboard was not useful.' },
  ), {
    status: 'superseded-static-candidate',
    reason: 'A newer approved static illustration replaced this draft.',
    preservePrevious: true,
  });
});

test('animation v2 manifest generation uses the generated status for unsuperseded entries', () => {
  assert.equal(typeof lifecycle?.resolveGeneratedEntryStatus, 'function', 'v2 generation must expose the status-preservation rule');
  assert.deepEqual(lifecycle.resolveGeneratedEntryStatus(
    { status: 'candidate-animation', reason: 'Existing candidate.' },
    { status: 'candidate-animation', reason: 'Current generated candidate.' },
  ), {
    status: 'candidate-animation',
    reason: 'Current generated candidate.',
    preservePrevious: false,
  });
});
