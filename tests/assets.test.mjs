import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAssetHandler } from '../desktop/assets.cjs';

test('offline entrypoint and bundled assets resolve beneath dist with CSP and original MIME', async () => {
  const root = path.resolve('dist');
  const requested = [];
  const handler = createAssetHandler(root, async url => { requested.push(fileURLToPath(url)); return new Response('<html>studio</html>', { headers: { 'content-type': 'text/html' } }); });
  const response = await handler({ url: 'studio://app/', method: 'GET' });
  assert.equal(requested[0], path.join(root, 'index.html'));
  assert.equal(await response.text(), '<html>studio</html>');
  assert.match(response.headers.get('content-security-policy'), /script-src 'self'/);
  assert.equal(response.headers.get('content-type'), 'text/html');
  await handler({ url: 'studio://app/_astro/app.js', method: 'GET' });
  assert.equal(requested[1], path.join(root, '_astro', 'app.js'));
});

test('offline protocol rejects foreign hosts, writes, malformed escapes, and traversal', async () => {
  let calls = 0;
  const handler = createAssetHandler(path.resolve('dist'), async () => { calls++; return new Response('unsafe'); });
  for (const [url, method, status] of [
    ['studio://foreign/', 'GET', 404], ['studio://app/', 'POST', 404],
    ['studio://app/%ZZ', 'GET', 400], ['studio://app/..%2Fpackage.json', 'GET', 403],
  ]) assert.equal((await handler({ url, method })).status, status);
  assert.equal(calls, 0);
});

test('missing assets fail closed', async () => {
  const handler = createAssetHandler(path.resolve('dist'), async () => { throw new Error('ENOENT'); });
  assert.equal((await handler({ url: 'studio://app/missing.js', method: 'GET' })).status, 404);
});
