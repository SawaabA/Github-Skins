import test from 'node:test';
import assert from 'node:assert/strict';
import { commitStoreWrite, nativeButtons } from '../src/lib/storage.mjs';

function fixture() {
  const store = {};
  const tx = { aborted: false, objectStore: () => store, abort() { this.aborted = true; } };
  return { store, tx, database: { transaction: () => tx } };
}
test('draft/preset writes wait for transaction completion', async () => {
  const { store, tx, database } = fixture();
  let complete = false;
  const pending = commitStoreWrite(database, 'media', actual => assert.equal(actual, store)).then(() => { complete = true; });
  await Promise.resolve(); assert.equal(complete, false);
  tx.oncomplete(); await pending; assert.equal(complete, true);
});
test('quota failures and aborted writes are reported', async () => {
  for (const event of ['onerror', 'onabort']) {
    const { tx, database } = fixture();
    const pending = commitStoreWrite(database, 'media', () => {});
    tx.error = new Error('Quota exceeded'); tx[event]();
    await assert.rejects(pending, /Quota exceeded/);
  }
});
test('synchronous write failure aborts transaction', async () => {
  const { tx, database } = fixture();
  await assert.rejects(commitStoreWrite(database, 'media', () => { throw new Error('Cannot clone'); }), /Cannot clone/);
  assert.equal(tx.aborted, true);
});
test('status refresh cannot enable native actions during a mutation', () => {
  assert.deepEqual(nativeButtons({ok: true, installed: true}, true), {applyDisabled: true, restoreDisabled: true, reopenDisabled: true});
  assert.deepEqual(nativeButtons({ok: true, installed: false}, false), {applyDisabled: false, restoreDisabled: true, reopenDisabled: false});
  assert.deepEqual(nativeButtons({ok: false, installed: true}, false), {applyDisabled: true, restoreDisabled: true, reopenDisabled: true});
});
