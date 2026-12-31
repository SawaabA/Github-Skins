import fs from 'node:fs/promises';
import path from 'node:path';
import { extractFile } from '@electron/asar';

const root = path.resolve(process.argv[2] ?? 'release/win-unpacked/resources');
const archive = path.join(root, 'app.asar');
async function files(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map(entry => entry.isDirectory()
    ? files(path.join(dir, entry.name)) : [path.join(dir, entry.name)]))).flat();
}
let checked = 0;
for (const dir of ['desktop', 'dist']) {
  for (const file of await files(dir)) {
    const packed = extractFile(archive, file);
    if (!packed.equals(await fs.readFile(file))) throw new Error(`Stale packaged file: ${file}`);
    checked++;
  }
}
for (const [source, target] of [['themes', 'themes'], ['public/assets', 'assets']]) {
  for (const file of await files(source)) {
    const packaged = path.join(root, target, path.relative(source, file));
    if (!(await fs.readFile(packaged)).equals(await fs.readFile(file))) throw new Error(`Stale resource: ${file}`);
    checked++;
  }
}
const sourceVersion = JSON.parse(await fs.readFile('package.json', 'utf8')).version;
for (const [source, target] of [
  ['LICENSE', 'LICENSE.skin-studio.txt'],
  ['node_modules/@fontsource-variable/manrope/LICENSE', 'licenses/Manrope-OFL.txt'],
  ['node_modules/@fontsource-variable/syne/LICENSE', 'licenses/Syne-OFL.txt'],
]) {
  if (!(await fs.readFile(path.join(root, '..', target))).equals(await fs.readFile(source))) throw new Error(`Missing or stale license: ${target}`);
  checked++;
}
const packagedVersion = JSON.parse(extractFile(archive, 'package.json')).version;
if (sourceVersion !== packagedVersion) throw new Error('Packaged version does not match source');
console.log(`Verified ${checked} packaged files and version ${sourceVersion}. This does not verify GUI behavior.`);
