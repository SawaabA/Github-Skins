import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const files = (await readdir('release')).filter(file => file.startsWith(`Skin-Studio-${version}-`) && /\.(exe|zip|dmg)$/.test(file)).sort();
if (!files.length) throw new Error('No release artifacts found. Build packages first.');
const lines = await Promise.all(files.map(async file => `${createHash('sha256').update(await readFile(`release/${file}`)).digest('hex')}  ${file}`));
await writeFile('release/SHA256SUMS.txt', `${lines.join('\n')}\n`);
console.log(`Checksummed ${files.length} release artifacts.`);
