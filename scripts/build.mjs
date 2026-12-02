import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ocrAssets } from './ocr-assets.mjs';

const project = new URL('../', import.meta.url);
const buildDirectory = resolve(fileURLToPath(project), process.env.PDF_BUILD_DIR ?? 'dist');
const output = pathToFileURL(buildDirectory + sep);
const site = new URL('site/', output);
const extension = new URL('extension/', output);
const reader = new URL(process.env.PDF_READER_URL ?? 'http://127.0.0.1:18739/');
const local = reader.protocol === 'http:' && reader.hostname === '127.0.0.1';
if ((!local && reader.protocol !== 'https:') || reader.search || reader.hash || reader.username || reader.password) {
  throw new Error('PDF_READER_URL must be a directory URL over HTTPS or local loopback HTTP.');
}
if (!reader.pathname.endsWith('/')) reader.pathname += '/';

await Promise.all([
  cp(new URL('public/', project), site, { recursive: true }),
  cp(new URL('extension/', project), extension, { recursive: true }),
]);

const pdfjs = new URL('node_modules/pdfjs-dist/', project);
const pdfjsOutput = new URL('pdfjs/', site);
await Promise.all([
  mkdir(new URL('web/', pdfjsOutput), { recursive: true }),
  mkdir(new URL('build/', pdfjsOutput), { recursive: true }),
]);
const assets = [
  'build/pdf.mjs', 'build/pdf.worker.mjs', 'web/pdf_viewer.css', 'web/pdf_viewer.mjs',
  'web/images', 'cmaps', 'iccs', 'standard_fonts', 'wasm', 'LICENSE',
];
await Promise.all(assets.map(path => cp(new URL(path, pdfjs), new URL(path, pdfjsOutput), { recursive: true })));
await Promise.all(Object.entries(ocrAssets).map(([target, source]) => (
  cp(new URL(`node_modules/${source}`, project), new URL(`ocr/${target}`, site))
)));

const manifestPath = new URL('manifest.json', extension);
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
manifest.host_permissions = [`${reader.origin}/*`];
manifest.externally_connectable.matches = [`${reader.origin}${reader.pathname}*`];
await Promise.all([
  writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`),
  writeFile(new URL('reader-location.mjs', extension), `export const readerUrl = ${JSON.stringify(reader.href)};\n`),
  writeFile(new URL('.nojekyll', site), ''),
]);

console.log(`Built ${buildDirectory} for ${reader.href}`);
