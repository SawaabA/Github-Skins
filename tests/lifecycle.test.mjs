import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { closeBeforeApply } = createRequire(import.meta.url)('../desktop/lifecycle.cjs');

test('apply skips closing when GitHub Desktop is already stopped', async () => {
  assert.equal(await closeBeforeApply({ isRunning: async () => false, confirm: () => assert.fail(), requestClose: () => assert.fail() }), true);
});
test('cancel never closes GitHub Desktop', async () => {
  assert.equal(await closeBeforeApply({ isRunning: async () => true, confirm: async () => false, requestClose: () => assert.fail() }), false);
});
test('apply waits for graceful shutdown', async () => {
  let running = true;
  assert.equal(await closeBeforeApply({ isRunning: async () => running, confirm: async () => true, requestClose: async () => {}, wait: async () => { running = false; } }), true);
});
test('a stalled shutdown blocks patching rather than forcing a kill', async () => {
  await assert.rejects(closeBeforeApply({ isRunning: async () => true, confirm: async () => true, requestClose: async () => {}, wait: async () => {}, attempts: 2 }), /No theme was changed/);
});
