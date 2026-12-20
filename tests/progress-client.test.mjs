import assert from 'node:assert/strict';
import test from 'node:test';
import * as progressClient from '../app/src/progress-client.js';

test('Serverless endpoint helper resolves callback results and forwards plain-object input', async () => {
  const calls = [];
  const webApp = { Serverless: { call(name, input, callback) {
    calls.push({ name, input });
    callback(null, { ok: true });
  } } };

  assert.deepEqual(await progressClient.callEndpoint(webApp, 'getProgress', {}), { ok: true });
  assert.deepEqual(calls, [{ name: 'getProgress', input: {} }]);
});

test('Serverless endpoint helper normalizes platform errors and unavailable clients', async () => {
  const webApp = { Serverless: { call(name, input, callback) {
    callback({ type: 'ENDPOINT_ERROR', message: 'conflict', parameters: { code: 'REVISION_CONFLICT' } });
  } } };
  await assert.rejects(progressClient.callEndpoint(webApp, 'saveReview', {}), { code: 'REVISION_CONFLICT' });
  await assert.rejects(progressClient.callEndpoint({}, 'getProgress', {}), { code: 'SERVERLESS_UNAVAILABLE' });
});
