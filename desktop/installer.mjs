import fs from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash, randomUUID } from 'node:crypto';

export const MARKER_BEGIN = '/* GITHUB-DESKTOP-SKIN:BEGIN */';
export const MARKER_END = '/* GITHUB-DESKTOP-SKIN:END */';
const LEGACY_BEGIN = '/* GITHUB-DESKTOP-GLASS:BEGIN */';
const LEGACY_END = '/* GITHUB-DESKTOP-GLASS:END */';
const THEMES = ['ember-bloom', 'violet-static', 'acid-moss', 'paper-signal', 'hello-kitty-pop', 'sakura-night', 'mint-choco', 'moon-jelly', 'glass-prism', 'custom-lab'];
const MEDIA_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const MAX_MEDIA_BYTES = 12 * 1024 * 1024;

function fail(message) { throw new Error(message); }
function inside(root, target) { const rel = path.relative(root, target); return rel === '' || (!rel.startsWith(`..${path.sep}`) && rel !== '..' && !path.isAbsolute(rel)); }

async function exists(file) { try { await fs.access(file); return true; } catch { return false; } }

export async function discoverInstallation({ platform = process.platform, localAppData = process.env.LOCALAPPDATA, home = os.homedir(), applicationsPath } = {}) {
  if (platform === 'win32') {
    if (!localAppData) fail('LOCALAPPDATA is unavailable; provide localAppData to locate GitHub Desktop.');
    const root = path.join(localAppData, 'GitHubDesktop');
    if (!(await exists(root))) fail(`GitHub Desktop was not found in '${root}'.`);
    const entries = await fs.readdir(root, { withFileTypes: true });
    const candidates = [];
    for (const entry of entries) {
      if (!entry.isDirectory() || !entry.name.startsWith('app-')) continue;
      const version = entry.name.slice(4);
      if (!/^\d+(?:\.\d+){1,3}$/.test(version)) continue;
      const appRoot = path.join(root, entry.name);
      const stylePath = path.join(appRoot, 'resources', 'app', 'renderer.css');
      if (await exists(stylePath)) {
        const resourceRoot = path.dirname(stylePath);
        const installation = { platform, version, root: appRoot, resourceRoot, stylePath, appRoot };
        const archive = path.join(path.dirname(resourceRoot), 'app.asar');
        if (await exists(archive)) installation.asarPath = archive;
        candidates.push({ version: version.split('.').map(Number), installation });
      }
    }
    candidates.sort((a, b) => { for (let i = 0; i < Math.max(a.version.length, b.version.length); i++) { const d = (b.version[i] ?? 0) - (a.version[i] ?? 0); if (d) return d; } return 0; });
    if (!candidates.length) fail('No patchable GitHub Desktop installation was found.');
    const result = candidates[0].installation;
    if (await exists(path.join(result.resourceRoot, 'app.asar'))) result.asarPath = path.join(result.resourceRoot, 'app.asar');
    return result;
  }
  if (platform === 'darwin') {
    const roots = applicationsPath ? [applicationsPath] : [path.join(home, 'Applications'), '/Applications'];
    for (const root of roots) {
      const bundle = path.join(root, 'GitHub Desktop.app');
      const stylePath = path.join(bundle, 'Contents', 'Resources', 'app', 'renderer.css');
      if (await exists(stylePath)) {
        const resourceRoot = path.dirname(stylePath);
        const result = { platform, version: 'unknown', root: bundle, appRoot: bundle, resourceRoot, stylePath };
        const archive = path.join(path.dirname(resourceRoot), 'app.asar');
        if (await exists(archive)) result.asarPath = archive;
        return result;
      }
      const asarStyle = path.join(bundle, 'Contents', 'Resources', 'app.asar');
      if (await exists(asarStyle)) fail(`GitHub Desktop at '${bundle}' stores its renderer in app.asar. Editing that archive is unsupported.`);
    }
    fail('GitHub Desktop was not found in /Applications or ~/Applications.');
  }
  fail(`Unsupported platform '${platform}'. GitHub Desktop skin installation supports Windows and macOS discovery only.`);
}

function removeBlock(content, begin, end) {
  const start = content.indexOf(begin);
  const firstEnd = content.indexOf(end);
  if (start < 0) {
    if (firstEnd >= 0) fail(`Skin end marker '${end}' exists without its begin marker; refusing to rewrite stylesheet.`);
    return content;
  }
  if (firstEnd >= 0 && firstEnd < start) fail('Skin end marker occurs before its begin marker; refusing to rewrite stylesheet.');
  if (content.indexOf(begin, start + begin.length) >= 0) fail(`Multiple skin markers '${begin}' found; refusing to rewrite stylesheet.`);
  const finish = content.indexOf(end, start + begin.length);
  if (finish < 0) fail(`Skin marker '${begin}' exists without its end marker; refusing to rewrite stylesheet.`);
  if (content.indexOf(end, finish + end.length) >= 0) fail(`Multiple skin end markers '${end}' found; refusing to rewrite stylesheet.`);
  const afterEnd = finish + end.length;
  const before = content.slice(0, start).replace(/[\r\n]+$/, '');
  const after = content.slice(afterEnd).replace(/^[\r\n]+/, '');
  return after ? `${before}\n${after}` : before;
}
function removeAllBlocks(content) { return removeBlock(removeBlock(content, MARKER_BEGIN, MARKER_END), LEGACY_BEGIN, LEGACY_END); }

function color(value, fallback, name) {
  value ??= fallback;
  if (typeof value !== 'string' || !/^#[\da-f]{6}$/i.test(value)) fail(`${name} must be a six-digit hex color.`);
  return value;
}
function enumValue(value, allowed, fallback, name) { value ??= fallback; if (!allowed.includes(value)) fail(`${name} must be one of: ${allowed.join(', ')}.`); return value; }
function bounded(value, fallback, min, max, name) { value ??= fallback; if (!Number.isInteger(value) || value < min || value > max) fail(`${name} must be an integer from ${min} to ${max}.`); return value; }
function normalizeSettings(settings = {}) {
  const theme = enumValue(settings.theme, THEMES, 'ember-bloom', 'theme');
  return {
    theme,
    customCanvas: color(settings.customCanvas, '#111827', 'customCanvas'), customSurface: color(settings.customSurface, '#243244', 'customSurface'), customAccent: color(settings.customAccent, '#71d6ff', 'customAccent'), customText: color(settings.customText, '#f2fbff', 'customText'),
    gradientStart: color(settings.gradientStart, '#111827', 'gradientStart'), gradientEnd: color(settings.gradientEnd, '#253b55', 'gradientEnd'),
    gradientDirection: enumValue(settings.gradientDirection, ['down', 'diagonal', 'across', 'radial'], 'diagonal', 'gradientDirection'),
    customGlass: enumValue(settings.customGlass, ['soft', 'medium', 'strong'], 'medium', 'customGlass'), customCorners: enumValue(settings.customCorners, ['square', 'soft', 'round', 'bubble'], 'round', 'customCorners'), customFont: enumValue(settings.customFont, ['system', 'rounded', 'serif', 'mono'], 'system', 'customFont'),
  };
}
function validateImage(bytes, ext, name) {
  const b = bytes;
  const valid = ext === '.png' ? b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
    : (ext === '.jpg' || ext === '.jpeg') ? b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
      : ext === '.gif' ? b.length >= 6 && ['GIF87a', 'GIF89a'].includes(b.subarray(0, 6).toString('ascii'))
        : ext === '.webp' ? b.length >= 12 && b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP' : false;
  if (!valid) fail(`Media '${name}' does not match its supported image format.`);
}
async function prepareMedia(media) {
  if (media == null) return [];
  if (!Array.isArray(media) || media.length > 3) fail('Provide at most three media images.');
  const result = [];
  for (let i = 0; i < media.length; i++) {
    const item = typeof media[i] === 'string' ? { path: media[i] } : media[i];
    if (!item || (typeof item.path !== 'string' && (!item.bytes || !item.name))) fail(`Media item ${i + 1} must include image bytes and a name.`);
    const label = item.path ?? item.name;
    const ext = (item.type && /^image\/(png|jpeg|webp|gif)$/i.test(item.type) ? `.${item.type.split('/')[1].replace('jpeg', 'jpg')}` : path.extname(label)).toLowerCase();
    if (!MEDIA_EXTENSIONS.has(ext)) fail('Custom media must be PNG, JPEG, WebP, or GIF.');
    let bytes;
    if (item.bytes !== undefined) {
      const isBytes = item.bytes instanceof Uint8Array || Array.isArray(item.bytes);
      if (!isBytes) fail(`Media item ${i + 1} bytes must be a byte array.`);
      if (item.bytes.length > MAX_MEDIA_BYTES) fail(`Each custom media image must be no larger than 12 MB.`);
      if (Array.isArray(item.bytes) && !item.bytes.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255)) fail(`Media item ${i + 1} bytes must be a byte array.`);
      bytes = Buffer.from(item.bytes);
    } else {
      const info = await fs.stat(item.path);
      if (info.size > MAX_MEDIA_BYTES) fail(`Each custom media image must be no larger than 12 MB.`);
      bytes = await fs.readFile(item.path);
    }
    if (bytes.length > MAX_MEDIA_BYTES) fail(`Each custom media image must be no larger than 12 MB.`);
    validateImage(bytes, ext, label);
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 10);
    result.push({ bytes, name: `user-media-${hash}${ext}`, size: bounded(item.size, 170, 80, 320, `media[${i + 1}].size`), x: bounded(item.x, [8, 50, 92][i], 0, 100, `media[${i + 1}].x`), y: bounded(item.y, 88, 0, 100, `media[${i + 1}].y`) });
  }
  return result;
}
function customCss(s) {
  const glass = { soft: ['0.94', '10px'], medium: ['0.78', '20px'], strong: ['0.62', '30px'] }[s.customGlass];
  const corners = { square: ['0px','0px'], soft: ['8px','5px'], round: ['16px','10px'], bubble: ['24px','16px'] }[s.customCorners];
  const fonts = { system: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', rounded: '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif', serif: 'Georgia, "Times New Roman", serif', mono: 'Consolas, "Courier New", monospace' };
  const backgrounds = { down: `linear-gradient(180deg, ${s.gradientStart}, ${s.gradientEnd})`, across: `linear-gradient(90deg, ${s.gradientStart}, ${s.gradientEnd})`, radial: `radial-gradient(circle at 70% 20%, ${s.gradientEnd}, ${s.gradientStart} 68%)`, diagonal: `linear-gradient(135deg, ${s.gradientStart}, ${s.gradientEnd})` };
  return `body.theme-dark {\n  --skin-canvas: ${s.customCanvas};\n  --skin-background: ${backgrounds[s.gradientDirection]};\n  --skin-panel: color-mix(in srgb, ${s.customSurface} ${Math.round(Number(glass[0]) * 100)}%, transparent);\n  --skin-panel-alt: color-mix(in srgb, ${s.customSurface} 88%, ${s.customAccent});\n  --skin-panel-strong: color-mix(in srgb, ${s.customSurface} 92%, ${s.customCanvas});\n  --skin-toolbar: color-mix(in srgb, ${s.customSurface} 78%, transparent);\n  --skin-input: color-mix(in srgb, ${s.customCanvas} 82%, ${s.customSurface});\n  --skin-accent: ${s.customAccent};\n  --skin-text: ${s.customText};\n  --skin-muted: color-mix(in srgb, ${s.customText} 68%, ${s.customSurface});\n  --skin-accent-hover: color-mix(in srgb, ${s.customAccent} 82%, white);\n  --skin-focus: ${s.customAccent};\n  --skin-link: ${s.customAccent};\n  --skin-link-hover: color-mix(in srgb, ${s.customAccent} 70%, white);\n  --skin-blur: ${glass[1]};\n  --skin-dialog-blur: ${glass[1]};\n  --skin-radius: ${corners[0]};\n  --skin-radius-small: ${corners[1]};\n  --skin-font: ${fonts[s.customFont]};\n}`;
}
async function atomicWrite(file, bytes) {
  const tmp = `${file}.github-skins-${randomUUID()}.tmp`;
  try { await fs.writeFile(tmp, bytes, { flag: 'wx' }); await fs.rename(tmp, file); }
  catch (error) { await fs.rm(tmp, { force: true }).catch(() => {}); throw error; }
}

export async function installTheme({ installation, settings = {}, media = [], themeRoot, assetSource } = {}) {
  if (!installation?.stylePath || !installation?.resourceRoot) fail('A discovered installation is required.');
  if (installation.asarPath) fail(`This installation uses app.asar at '${installation.asarPath}'. Editing packaged app resources is unsupported.`);
  if (!['win32', 'darwin'].includes(installation.platform)) fail(`Theme installation is unsupported on '${installation.platform}'.`);
  const opts = normalizeSettings(settings);
  const mediaItems = await prepareMedia(media);
  const stylePath = path.resolve(installation.stylePath);
  const resourceRoot = path.resolve(installation.resourceRoot);
  if (!inside(resourceRoot, stylePath)) fail('Stylesheet must be inside the installation resource directory.');
  const backupPath = `${stylePath}.github-skins-backup`;
  const assetRoot = path.join(resourceRoot, 'github-skins-assets');
  const source = assetSource ?? path.resolve(themeRoot ?? '.', '..', 'public', 'assets', 'ember-bloom.png');
  const themeDir = themeRoot ?? path.resolve('themes');
  const [current, themeCss, coreCss, defaultAsset] = await Promise.all([
    fs.readFile(stylePath, 'utf8'), fs.readFile(path.join(themeDir, `${opts.theme}.css`), 'utf8'), fs.readFile(path.join(themeDir, 'core.css'), 'utf8'), fs.readFile(source),
  ]);
  validateImage(defaultAsset, '.png', source);
  if (await exists(assetRoot) && !(await fs.stat(assetRoot)).isDirectory()) fail(`Asset path '${assetRoot}' is not a directory.`);
  const customMedia = mediaItems.map((m) => `url("./github-skins-assets/${m.name}")`);
  const mediaCss = mediaItems.length ? `body.theme-dark {\n${[0,1,2].map(i => `  --skin-companion-${i+1}: ${customMedia[i] ?? 'none'};`).join('\n')}\n${[0,1,2].map((_,i) => `  --skin-companion-size-${i+1}: ${mediaItems[i]?.size ?? 170}px;`).join('\n')}\n${[0,1,2].map((_,i) => `  --skin-companion-x-${i+1}: ${mediaItems[i]?.x ?? [8,50,92][i]}%;\n  --skin-companion-y-${i+1}: ${mediaItems[i]?.y ?? 88}%;`).join('\n')}\n}` : '';
  const skin = `${MARKER_BEGIN}\n/* GITHUB-DESKTOP-SKIN:THEME ${opts.theme} */\n${themeCss.trim()}\n\n${coreCss.trim()}\n\n${mediaCss}${opts.theme === 'custom-lab' ? `\n${customCss(opts)}` : ''}\n${MARKER_END}`;
  const base = removeAllBlocks(current).trimEnd();
  const patched = `${base}\n\n${skin.trim()}\n`;
  // All inputs are validated before the transaction starts. Roll back CSS and newly-created assets on failure.
  const hadBackup = await exists(backupPath), hadAssetDir = await exists(assetRoot), writtenAssets = [];
  try {
    if (!hadBackup) await fs.copyFile(stylePath, backupPath, fsConstants.COPYFILE_EXCL).catch(async (err) => { if (err.code !== 'EEXIST') throw err; });
    await fs.mkdir(assetRoot, { recursive: true });
    const assets = [{ name: 'ember-bloom.png', bytes: defaultAsset }, ...mediaItems.map(m => ({ name: m.name, bytes: m.bytes }))];
    for (const asset of assets) {
      const dest = path.join(assetRoot, asset.name);
      if (await exists(dest)) {
        const info = await fs.stat(dest);
        if (!info.isFile()) fail(`Asset destination '${dest}' is not a file.`);
        const existing = await fs.readFile(dest);
        if (!existing.equals(asset.bytes)) fail(`Asset destination '${dest}' exists with different content; refusing to overwrite it.`);
      } else { await atomicWrite(dest, asset.bytes); writtenAssets.push(dest); }
    }
    await atomicWrite(stylePath, patched);
  } catch (error) {
    for (const file of writtenAssets) await fs.rm(file, { force: true }).catch(() => {});
    if (!hadAssetDir) await fs.rmdir(assetRoot).catch(() => {});
    if (!hadBackup && await exists(backupPath)) await fs.rm(backupPath, { force: true }).catch(() => {});
    throw error;
  }
  return { installed: true, theme: opts.theme, version: installation.version, stylePath, backupPath, assetRoot, warning: installation.platform === 'darwin' ? 'Editing renderer.css inside the signed app bundle may invalidate its code signature and affect macOS launch checks.' : undefined };
}

export async function uninstallTheme(installation) {
  if (!installation?.stylePath) fail('A discovered installation is required.');
  const current = await fs.readFile(installation.stylePath, 'utf8');
  const stripped = removeAllBlocks(current);
  const installed = current.includes(MARKER_BEGIN) || current.includes(LEGACY_BEGIN);
  if (!installed) return { removed: false, stylePath: installation.stylePath };
  const backupPath = `${installation.stylePath}.github-skins-backup`;
  let output = Buffer.from(`${stripped.trimEnd()}\n`, 'utf8');
  if (await exists(backupPath)) {
    const backup = await fs.readFile(backupPath);
    if (stripped.trimEnd() === backup.toString('utf8').trimEnd()) output = backup;
  }
  await atomicWrite(installation.stylePath, output);
  // Only remove hash-verified companions referenced by the removed theme.
  // Preserve files referenced by restored CSS, modified files, and unknown assets.
  const removedAssets = [], warnings = [];
  const assetRoot = path.join(path.dirname(installation.stylePath), 'github-skins-assets');
  const names = new Set([...current.matchAll(/github-skins-assets\/(user-media-([a-f0-9]{10})\.(?:png|jpe?g|webp|gif))/g)].map(match => match[1]));
  for (const name of names) {
    if (output.toString('utf8').includes(name)) continue;
    try {
      if ((await fs.lstat(assetRoot)).isSymbolicLink()) { warnings.push('Companion directory is a link; cleanup skipped.'); break; }
      const file = path.join(assetRoot, name);
      const info = await fs.lstat(file);
      if (!info.isFile() || info.isSymbolicLink()) continue;
      const hash = createHash('sha256').update(await fs.readFile(file)).digest('hex').slice(0, 10);
      if (!name.startsWith(`user-media-${hash}.`)) { warnings.push(`Preserved modified companion: ${name}`); continue; }
      await fs.unlink(file);
      removedAssets.push(name);
    } catch (error) {
      if (error.code !== 'ENOENT') warnings.push(`Could not remove companion ${name}: ${error.message}`);
    }
  }
  return { removed: true, stylePath: installation.stylePath, removedAssets, warnings };
}

export async function getStatus(installation) {
  if (!installation?.stylePath) fail('A discovered installation is required.');
  const current = await fs.readFile(installation.stylePath, 'utf8');
  const installed = current.includes(MARKER_BEGIN) || current.includes(LEGACY_BEGIN);
  const match = current.match(/\/\* GITHUB-DESKTOP-SKIN:THEME ([a-z-]+) \*\//);
  const backupPath = `${installation.stylePath}.github-skins-backup`;
  return { version: installation.version, stylePath: installation.stylePath, installed, theme: match?.[1] ?? (installed ? 'legacy glass' : 'none'), backupExists: await exists(backupPath), backupPath };
}
