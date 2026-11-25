const path = require('node:path');
const { pathToFileURL } = require('node:url');

const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-src 'none'; form-action 'none'";

function createAssetHandler(root, fetchFile) {
  root = path.resolve(root);
  return async request => {
    const url = new URL(request.url);
    if (url.host !== 'app' || request.method !== 'GET') return new Response('Not found', { status: 404 });
    let filename;
    try { filename = path.resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)); }
    catch { return new Response('Bad request', { status: 400 }); }
    if (!filename.startsWith(root + path.sep)) return new Response('Forbidden', { status: 403 });
    try {
      const response = await fetchFile(pathToFileURL(filename).href);
      const headers = new Headers(response.headers);
      headers.set('Content-Security-Policy', CSP);
      headers.set('X-Content-Type-Options', 'nosniff');
      return new Response(response.body, { status: response.status, headers });
    } catch { return new Response('Not found', { status: 404 }); }
  };
}

module.exports = { createAssetHandler };
