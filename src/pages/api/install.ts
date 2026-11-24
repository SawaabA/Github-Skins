import type { APIRoute } from 'astro';
import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { themes } from '../../data/themes';

export const prerender = false;

const run = promisify(execFile);
const allowedThemes = new Set(themes.map((theme) => theme.id));
const allowedMedia = new Map([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);
const maxMediaBytes = 12 * 1024 * 1024;

export const POST: APIRoute = async ({ request }) => {
  try {
    const data = await request.formData();
    const theme = String(data.get('theme') ?? '');
    const size = Number(data.get('size') ?? 180);
    const motion = String(data.get('motion') ?? 'float');
    const mediaFiles = data.getAll('media').filter((item): item is File => item instanceof File && item.size > 0).slice(0, 3);
    const canvas = String(data.get('customCanvas') ?? '#111827');
    const surface = String(data.get('customSurface') ?? '#243244');
    const accent = String(data.get('customAccent') ?? '#71d6ff');
    const glass = String(data.get('customGlass') ?? 'medium');

    if (!allowedThemes.has(theme as never)) {
      return Response.json({ ok: false, message: 'That theme is not available.' }, { status: 400 });
    }
    if (!Number.isFinite(size) || size < 80 || size > 320) {
      return Response.json({ ok: false, message: 'The media controls are outside their supported range.' }, { status: 400 });
    }
    if (!['still', 'float', 'bob'].includes(motion)) {
      return Response.json({ ok: false, message: 'The media placement is not supported.' }, { status: 400 });
    }
    if (![canvas, surface, accent].every((color) => /^#[0-9a-f]{6}$/i.test(color)) || !['soft', 'medium', 'strong'].includes(glass)) {
      return Response.json({ ok: false, message: 'The custom theme settings are not valid.' }, { status: 400 });
    }

    const args = [
      '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(process.cwd(), 'GitHubSkin.ps1'),
      '-Action', 'Install', '-Theme', theme, '-MediaSize', String(size), '-MediaMotion', motion,
      '-CustomCanvas', canvas, '-CustomSurface', surface, '-CustomAccent', accent, '-CustomGlass', glass, '-Force',
    ];

    const runtimeDir = path.join(process.cwd(), '.runtime');
    await mkdir(runtimeDir, { recursive: true });
    for (const [index, media] of mediaFiles.entries()) {
      const extension = allowedMedia.get(media.type);
      if (!extension || media.size > maxMediaBytes) {
        return Response.json({ ok: false, message: 'Use a PNG, JPEG, WebP, or GIF no larger than 12 MB.' }, { status: 400 });
      }
      const mediaPath = path.join(runtimeDir, `user-media-${index + 1}${extension}`);
      await writeFile(mediaPath, Buffer.from(await media.arrayBuffer()));
      args.push(`-MediaPath${index + 1}`, mediaPath);
    }

    const result = await run('powershell.exe', args, { cwd: process.cwd(), windowsHide: true, timeout: 30_000 });
    return Response.json({ ok: true, message: result.stdout.trim() || 'Theme installed. Restart GitHub Desktop.' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The theme could not be installed.';
    return Response.json({ ok: false, message }, { status: 500 });
  }
};
