import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { discoverInstallation, getStatus, installTheme, uninstallTheme, MARKER_BEGIN, MARKER_END } from '../desktop/installer.mjs';

const repo = path.resolve(import.meta.dirname, '..');
const png = Buffer.from([137,80,78,71,13,10,26,10,1,2,3]);

test('every theme installs three ordered companions and restores original bytes', async t => {
  const dir = await tempDir(t); const installation = await fakeInstall(dir);
  const original = await fs.readFile(installation.stylePath);
  const themeRoot = path.join(repo, 'themes');
  const themes = (await fs.readdir(themeRoot)).filter(name => name.endsWith('.css') && name !== 'core.css');
  assert.equal(themes.length, 10);
  for (const file of themes) {
    const theme = file.slice(0, -4);
    const result = await installTheme({installation, settings: {theme}, themeRoot,
      assetSource: path.join(repo, 'public/assets/ember-bloom.png'),
      media: [0, 1, 2].map(i => ({name: `${i}.gif`, type: 'image/gif', bytes: Buffer.from(`GIF89a${i}`), size: [110, 230, 290][i], x: [0, 50, 100][i], y: [100, 50, 0][i]}))});
    const css = await fs.readFile(installation.stylePath, 'utf8');
    assert.equal((await getStatus(installation)).theme, theme);
    for (let i = 0; i < 3; i++) {
      assert.ok(css.includes(`--skin-companion-size-${i + 1}: ${[110, 230, 290][i]}px;`));
      assert.ok(css.includes(`--skin-companion-x-${i + 1}: ${[0, 50, 100][i]}%;`));
    }
    const names = [...css.matchAll(/--skin-companion-\d: url\("\.\/github-skins-assets\/([^"\)]+)"\)/g)].map(match => match[1]);
    assert.equal(names.length, 3);
    for (let i = 0; i < 3; i++) assert.equal(await fs.readFile(path.join(result.assetRoot, names[i]), 'utf8'), `GIF89a${i}`);
    const removed = await uninstallTheme(installation);
    assert.equal(removed.removedAssets.length, 3);
    assert.deepEqual(await fs.readFile(installation.stylePath), original);
  }
});

test('orphan, reversed, and duplicate end markers fail without writing', async t => {
  const dir = await tempDir(t); const installation = await fakeInstall(dir);
  for (const content of [MARKER_END, `${MARKER_END}\n${MARKER_BEGIN}`, `${MARKER_BEGIN}\nx\n${MARKER_END}\n${MARKER_END}`]) {
    await fs.writeFile(installation.stylePath, content);
    await assert.rejects(uninstallTheme(installation), /marker/);
    await assert.rejects(installTheme({installation, themeRoot: path.join(repo, 'themes'), assetSource: path.join(repo, 'public/assets/ember-bloom.png')}), /marker/);
    assert.equal(await fs.readFile(installation.stylePath, 'utf8'), content);
    await assert.rejects(fs.access(`${installation.stylePath}.github-skins-backup`));
  }
});
async function tempDir(t) { const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'skin-installer-')); t.after(() => fs.rm(dir, { recursive: true, force: true })); return dir; }
async function fakeInstall(dir, platform = 'win32') {
  const resourceRoot = path.join(dir, 'resources', 'app');
  await fs.mkdir(resourceRoot, { recursive: true });
  const stylePath = path.join(resourceRoot, 'renderer.css');
  await fs.writeFile(stylePath, '/* original renderer */\nbody { color: white; }\n');
  return { platform, version: '3.4.5', root: dir, resourceRoot, stylePath };
}

test('Windows discovery selects newest valid version and ignores malformed directories', async (t) => {
  const dir = await tempDir(t); const root = path.join(dir, 'GitHubDesktop');
  for (const version of ['app-3.1.9', 'app-3.12.0', 'app-preview', 'app-3.2']) {
    const css = path.join(root, version, 'resources', 'app', 'renderer.css');
    await fs.mkdir(path.dirname(css), { recursive: true }); await fs.writeFile(css, 'x');
  }
  const result = await discoverInstallation({ platform: 'win32', localAppData: dir });
  assert.equal(result.version, '3.12.0');
  assert.match(result.stylePath, /app-3\.12\.0/);
});

test('install backs up original once, installs validated theme/media, reports status and uninstalls', async (t) => {
  const dir = await tempDir(t); const installation = await fakeInstall(dir);
  const artwork = path.join(dir, 'art.png'); await fs.writeFile(artwork, png);
  const options = { installation, settings: { theme: 'custom-lab', customAccent: '#abc123', customGlass: 'strong' }, media: [{ path: artwork, size: 190, x: 27, y: 72 }], themeRoot: path.join(repo, 'themes'), assetSource: path.join(repo, 'public', 'assets', 'ember-bloom.png') };
  const result = await installTheme(options);
  assert.equal(result.theme, 'custom-lab');
  assert.equal(await fs.readFile(result.backupPath, 'utf8'), '/* original renderer */\nbody { color: white; }\n');
  const firstBackup = await fs.readFile(result.backupPath);
  await fs.writeFile(installation.stylePath, 'user addition\n');
  await installTheme(options);
  assert.deepEqual(await fs.readFile(result.backupPath), firstBackup);
  const css = await fs.readFile(installation.stylePath, 'utf8');
  assert.match(css, /--skin-accent: #abc123/);
  assert.match(css, /--skin-companion-x-1: 27%/);
  assert.equal(css.split(MARKER_BEGIN).length - 1, 1);
  assert.equal((await getStatus(installation)).theme, 'custom-lab');
  const removed = await uninstallTheme(installation);
  assert.equal(removed.removed, true);
  assert.match(await fs.readFile(installation.stylePath, 'utf8'), /user addition/);
  assert.doesNotMatch(await fs.readFile(installation.stylePath, 'utf8'), new RegExp(MARKER_BEGIN));
  assert.equal(removed.removedAssets.length, 1);
  await assert.rejects(fs.access(path.join(result.assetRoot, removed.removedAssets[0])));
});

test('invalid media and settings are rejected before renderer or backup changes', async (t) => {
  const dir = await tempDir(t); const installation = await fakeInstall(dir);
  const bad = path.join(dir, 'bad.png'); await fs.writeFile(bad, 'not png');
  const base = { installation, themeRoot: path.join(repo, 'themes'), assetSource: path.join(repo, 'public', 'assets', 'ember-bloom.png') };
  await assert.rejects(installTheme({ ...base, media: [{ path: bad }] }), /does not match/);
  await assert.rejects(installTheme({ ...base, settings: { theme: '../evil' } }), /theme must be one of/);
  assert.equal(await fs.readFile(installation.stylePath, 'utf8'), '/* original renderer */\nbody { color: white; }\n');
  await assert.rejects(fs.access(`${installation.stylePath}.github-skins-backup`));
});

test('marker corruption is refused and malformed macOS packaged resources fail clearly', async (t) => {
  const dir = await tempDir(t); const installation = await fakeInstall(dir);
  await fs.writeFile(installation.stylePath, `${MARKER_BEGIN}\nno end`);
  await assert.rejects(uninstallTheme(installation), /end marker/);
  const apps = path.join(dir, 'Applications'); const bundle = path.join(apps, 'GitHub Desktop.app', 'Contents', 'Resources');
  await fs.mkdir(bundle, { recursive: true }); await fs.writeFile(path.join(bundle, 'app.asar'), 'packed');
  await assert.rejects(discoverInstallation({ platform: 'darwin', home: dir, applicationsPath: apps }), /app\.asar/);
});

test('uninstall is idempotent and preserves legacy unrelated stylesheet content', async (t) => {
  const dir = await tempDir(t); const installation = await fakeInstall(dir);
  const original = 'a { color: red; }\n';
  await fs.writeFile(installation.stylePath, `${original}/* GITHUB-DESKTOP-GLASS:BEGIN */\nold\n/* GITHUB-DESKTOP-GLASS:END */\n`);
  assert.equal((await uninstallTheme(installation)).removed, true);
  assert.equal((await uninstallTheme(installation)).removed, false);
  assert.equal(await fs.readFile(installation.stylePath, 'utf8'), `${original.trimEnd()}\n`);
  assert.ok(MARKER_END);
});

test('macOS loose renderer discovery reports signature risk and uninstall restores exact original bytes', async (t) => {
  const dir = await tempDir(t); const appRoot = path.join(dir, 'GitHub Desktop.app');
  const resourceRoot = path.join(appRoot, 'Contents', 'Resources', 'app');
  await fs.mkdir(resourceRoot, { recursive: true });
  const stylePath = path.join(resourceRoot, 'renderer.css');
  const original = Buffer.from('/* mac original */\r\nbody { color: #eee; }\r\n\r\n', 'utf8');
  await fs.writeFile(stylePath, original);
  const installation = await discoverInstallation({ platform: 'darwin', home: dir, applicationsPath: dir });
  const result = await installTheme({ installation, themeRoot: path.join(repo, 'themes'), assetSource: path.join(repo, 'public', 'assets', 'ember-bloom.png') });
  assert.match(result.warning, /signature/i);
  assert.deepEqual(await fs.readFile(`${stylePath}.github-skins-backup`), original);
  assert.equal((await uninstallTheme(installation)).removed, true);
  assert.deepEqual(await fs.readFile(stylePath), original);
});

test('media byte arrays are checked before allocation; each image may be up to 12 MB', async (t) => {
  const dir = await tempDir(t); const installation = await fakeInstall(dir);
  const validGif = (length) => { const b = new Array(length).fill(0); b[0]=71; b[1]=73; b[2]=70; b[3]=56; b[4]=57; b[5]=97; return b; };
  const media = [1,2,3].map(() => ({ name: 'picture.gif', type: 'image/gif', bytes: validGif(8 * 1024 * 1024) }));
  const result = await installTheme({ installation, media, themeRoot: path.join(repo, 'themes'), assetSource: path.join(repo, 'public', 'assets', 'ember-bloom.png') });
  assert.equal(result.installed, true);
  const second = await fakeInstall(path.join(dir, 'second'));
  const oversized = new Array(12 * 1024 * 1024 + 1);
  Object.defineProperty(oversized, '0', { get() { throw new Error('Oversized array must not be traversed or copied'); } });
  await assert.rejects(installTheme({ installation: second, media: [{ name: 'large.gif', bytes: oversized }] }), /no larger than 12 MB/);
  await assert.rejects(installTheme({ installation: second, media: [{ name: 'bad.gif', type: 'image/gif', bytes: [71,73,70,56,57,97,256] }], themeRoot: path.join(repo, 'themes'), assetSource: path.join(repo, 'public', 'assets', 'ember-bloom.png') }), /byte array/);
  await assert.rejects(installTheme({ installation: second, media: [{ name: 'large.gif', type: 'image/gif', bytes: validGif(12 * 1024 * 1024 + 1) }], themeRoot: path.join(repo, 'themes'), assetSource: path.join(repo, 'public', 'assets', 'ember-bloom.png') }), /no larger than 12 MB/);
});

test('restore preserves modified, unknown, and still-referenced companion files', async (t) => {
  const dir = await tempDir(t); const installation = await fakeInstall(dir);
  const args = { installation, themeRoot: path.join(repo, 'themes'), assetSource: path.join(repo, 'public', 'assets', 'ember-bloom.png'), media: [{ name: 'x.png', bytes: png }] };
  const result = await installTheme(args);
  const name = (await fs.readdir(result.assetRoot)).find(name => name.startsWith('user-media-'));
  const file = path.join(result.assetRoot, name);
  await fs.writeFile(file, 'user modification');
  const unknown = path.join(result.assetRoot, 'personal.gif');
  await fs.writeFile(unknown, 'keep');
  const restored = await uninstallTheme(installation);
  assert.equal(restored.warnings.length, 1);
  assert.equal(await fs.readFile(file, 'utf8'), 'user modification');
  assert.equal(await fs.readFile(unknown, 'utf8'), 'keep');
  await fs.writeFile(file, png);
  await fs.appendFile(installation.stylePath, `\n/* retain github-skins-assets/${name} */\n`);
  await installTheme(args);
  const second = await uninstallTheme(installation);
  assert.deepEqual(second.removedAssets, []);
  assert.deepEqual(await fs.readFile(file), png);
});

test('setting bounds fail early and a failed asset write rolls back the new backup', async (t) => {
  const dir = await tempDir(t); const installation = await fakeInstall(dir);
  const args = { installation, themeRoot: path.join(repo, 'themes'), assetSource: path.join(repo, 'public', 'assets', 'ember-bloom.png') };
  await assert.rejects(installTheme({ ...args, settings: { customAccent: '#12345g' } }), /six-digit hex/);
  await assert.rejects(installTheme({ ...args, media: [{ name: 'x.png', type: 'image/png', bytes: [...png], x: 101 }] }), /integer from 0 to 100/);
  const assetRoot = path.join(installation.resourceRoot, 'github-skins-assets');
  await fs.mkdir(path.join(assetRoot, 'ember-bloom.png'), { recursive: true });
  await assert.rejects(installTheme(args), /not a file/);
  assert.equal(await fs.readFile(installation.stylePath, 'utf8'), '/* original renderer */\nbody { color: white; }\n');
  await assert.rejects(fs.access(`${installation.stylePath}.github-skins-backup`));
});
