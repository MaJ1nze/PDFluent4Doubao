import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ocrAssets } from './scripts/ocr-assets.mjs';

const host = '127.0.0.1';
const port = Number(process.env.PORT ?? 18739);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error('PORT must be an integer between 1024 and 65535.');
}

const publicDir = fileURLToPath(new URL('./public', import.meta.url));
const dependenciesDir = fileURLToPath(new URL('./node_modules', import.meta.url));
const pdfjsDir = resolve(dependenciesDir, 'pdfjs-dist');
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
};
const viewerAssets = new Set(['/index.html', '/reader.css', '/reader.mjs', '/ocr.mjs', '/handoff.mjs', '/favicon.svg']);
const vendorSubdirs = new Set(['build', 'web', 'cmaps', 'iccs', 'standard_fonts', 'wasm']);
const prefix = '/pdfjs/';

function assetPath(pathname) {
  if (pathname === '/') pathname = '/index.html';
  if (viewerAssets.has(pathname)) return resolve(publicDir, pathname.slice(1));
  if (pathname.startsWith('/ocr/')) {
    const relative = pathname.slice('/ocr/'.length);
    return Object.hasOwn(ocrAssets, relative) ? resolve(dependenciesDir, ocrAssets[relative]) : null;
  }
  if (!pathname.startsWith(prefix)) return null;
  const relative = pathname.slice(prefix.length);
  const path = resolve(pdfjsDir, relative);
  return vendorSubdirs.has(relative.split('/')[0]) && path.startsWith(pdfjsDir + sep) ? path : null;
}

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');

  if (req.headers.host !== host + ':' + port) {
    res.writeHead(403).end();
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  try {
    const path = assetPath(decodeURIComponent(new URL(req.url, 'http://' + host).pathname));
    if (!path) return res.writeHead(404).end();
    const file = await stat(path);
    if (!file.isFile()) return res.writeHead(404).end();

    res.writeHead(200, {
      'Content-Type': mimeTypes[extname(path)] ?? 'application/octet-stream',
      'Content-Length': file.size,
      'Cache-Control': path.startsWith(dependenciesDir + sep) ? 'public, max-age=3600' : 'no-cache',
    });
    if (req.method === 'HEAD') res.end();
    else createReadStream(path).on('error', () => res.destroy()).pipe(res);
  } catch (error) {
    res.writeHead(error.code === 'ENOENT' || error instanceof URIError ? 404 : 500).end();
  }
});

server.listen(port, host, () => {
  console.log('PDF reader: http://' + host + ':' + port);
});
