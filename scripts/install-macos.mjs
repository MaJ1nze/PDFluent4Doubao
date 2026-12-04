import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildMacApp } from './macos-app.mjs';

const [extensionId] = process.argv.slice(2);
if (process.platform !== 'darwin' || !/^[a-p]{32}$/.test(extensionId ?? '')) {
  console.error('Usage on macOS: npm run install:macos -- <Chrome extension ID>');
  process.exit(1);
}

const staging = await mkdtemp(join(tmpdir(), 'pdfluent-build-'));
try {
  const app = join(staging, 'PDFluent.app');
  await buildMacApp(app);
  const installer = fileURLToPath(new URL('../macos/install.sh', import.meta.url));
  execFileSync('/bin/sh', [installer, extensionId, app], { stdio: 'inherit' });
} finally {
  await rm(staging, { recursive: true, force: true });
}
