import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = new URL('../', import.meta.url);
const source = fileURLToPath(new URL('macos/PDFluent.swift', project));

export async function buildMacApp(app, universal = false) {
  if (process.platform !== 'darwin') throw new Error('Building PDFluent requires macOS.');
  const { version } = JSON.parse(await readFile(new URL('extension/manifest.json', project), 'utf8'));
  const bundle = join(app, 'Contents');
  const executable = join(bundle, 'MacOS', 'PDFluent');
  await mkdir(join(bundle, 'MacOS'), { recursive: true });
  await writeFile(join(bundle, 'Info.plist'), `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
  <key>CFBundleIdentifier</key><string>io.github.maj1nze.pdfluent</string>
  <key>CFBundleName</key><string>PDFluent</string>
  <key>CFBundleExecutable</key><string>PDFluent</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>${version}</string>
  <key>CFBundleVersion</key><string>${version}</string>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
  <key>LSUIElement</key><true/>
</dict></plist>
`);
  if (universal) {
    const objects = await mkdtemp(join(tmpdir(), 'pdfluent-mach-o-'));
    try {
      const slices = ['arm64', 'x86_64'].map(architecture => {
        const binary = join(objects, architecture);
        execFileSync('/usr/bin/swiftc', ['-O', '-target', architecture + '-apple-macos12.0', source, '-o', binary], { stdio: 'inherit' });
        return binary;
      });
      execFileSync('/usr/bin/lipo', ['-create', ...slices, '-output', executable], { stdio: 'inherit' });
    } finally {
      await rm(objects, { recursive: true, force: true });
    }
  } else {
    execFileSync('/usr/bin/swiftc', ['-O', source, '-o', executable], { stdio: 'inherit' });
  }
  execFileSync('/usr/bin/codesign', ['--sign', '-', '--force', app], { stdio: 'inherit' });
}
