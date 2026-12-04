import { execFileSync } from 'node:child_process';
import { copyFile, cp, mkdir, mkdtemp, rename, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { buildMacApp } from './macos-app.mjs';

const project = new URL('../', import.meta.url);
const output = resolve(process.argv[2] ?? 'dist/release');
await mkdir(output, { recursive: true });
const staging = await mkdtemp(join(output, '.pdfluent-package-'));
const folder = join(staging, 'PDFluent');
const name = 'PDFluent-macOS.zip';

try {
  await mkdir(folder);
  await Promise.all([
    cp(new URL('extension/', project), join(folder, 'extension'), { recursive: true }),
    copyFile(new URL('macos/install.sh', project), join(folder, 'install.sh')),
    copyFile(new URL('README.md', project), join(folder, 'README.md')),
    copyFile(new URL('README.zh-CN.md', project), join(folder, 'README.zh-CN.md')),
    buildMacApp(join(folder, 'PDFluent.app'), true),
  ]);
  const archive = join(staging, name);
  execFileSync('/usr/bin/ditto', ['-c', '-k', '--norsrc', '--keepParent', folder, archive], { stdio: 'inherit' });
  await rename(archive, join(output, name));
} finally {
  await rm(staging, { recursive: true, force: true });
}
console.log(join(output, name));
