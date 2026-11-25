import { spawnSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

// Disable Astro's optional compile cache: cache locks can stall concurrent Windows builds.
for (const command of ['check', 'build']) {
  const result = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', command], {
    stdio: 'inherit', env: { ...process.env, CI: 'true', ASTRO_TELEMETRY_DISABLED: '1' },
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const icon = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect x="32" y="32" width="960" height="960" rx="240" fill="#111917"/>
  <path d="M242 620 512 468 782 620 512 772Z" fill="#4b7466"/>
  <path d="M242 490 512 338 782 490 512 642Z" fill="#89b89e"/>
  <path d="M242 360 512 208 782 360 512 512Z" fill="#d0edcc"/>
  <circle cx="775" cy="230" r="48" fill="#eebbd0"/>
</svg>`);
await mkdir('build', { recursive: true });
await writeFile('build/icon.png', await sharp(icon).png().toBuffer());
const png = await sharp(icon).resize(256).png().toBuffer();
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12);
header.writeUInt32LE(png.length, 14); header.writeUInt32LE(22, 18);
await writeFile('build/icon.ico', Buffer.concat([header, png]));
