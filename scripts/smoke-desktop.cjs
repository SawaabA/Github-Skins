// Runs the real desktop entrypoint against a disposable GitHub Desktop fixture.
// OS process control, dialogs and reopening are stubbed; IPC/storage/rendering are real.
const { app, dialog, shell } = require('electron');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const { promisify } = require('node:util');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');
const packaged = process.argv.includes('--packaged');
const results = [];
let running = false;
let response = 1;
let closed = 0;
let reopened = 0;
let window;
const rendererErrors = [];
const original = '/* isolated smoke-test renderer */\nbody { color: white; }\n';

async function main() {
  assert.equal(process.platform, 'win32', 'This smoke harness currently covers Windows.');
  const output = path.join(root, 'test-results');
  fsSync.mkdirSync(output, { recursive: true });
  const fixture = fsSync.mkdtempSync(path.join(output, 'desktop-'));
  const local = path.join(fixture, 'local');
  const appRoot = path.join(local, 'GitHubDesktop', 'app-3.7.0');
  const stylesheet = path.join(appRoot, 'resources/app/renderer.css');
  fsSync.mkdirSync(path.dirname(stylesheet), { recursive: true });
  fsSync.mkdirSync(path.join(fixture, 'profile'), { recursive: true });
  fsSync.writeFileSync(stylesheet, original);
  fsSync.writeFileSync(path.join(appRoot, 'GitHubDesktop.exe'), 'test fixture; never executed');
  process.env.LOCALAPPDATA = local;
  app.setPath('userData', path.join(fixture, 'profile'));
  // These guards ensure no real application can be closed or launched by a test.
  const execFile = () => { throw new Error('Unexpected process invocation'); };
  execFile[promisify.custom] = async (file) => {
    if (file === 'tasklist.exe') return { stdout: running ? '"GitHubDesktop.exe","1"' : '', stderr: '' };
    if (file === 'powershell.exe') { closed++; running = false; return {stdout: '', stderr: ''}; }
    throw new Error(`Unexpected process invocation: ${file}`);
  };
  childProcess.execFile = execFile;
  dialog.showMessageBox = async () => ({ response });
  dialog.showErrorBox = (_title, message) => { throw new Error(message); };
  shell.openPath = async target => { assert.equal(target, path.join(appRoot, 'GitHubDesktop.exe')); reopened++; return ''; };
  if (packaged) {
    Object.defineProperty(app, 'isPackaged', { value: true });
    Object.defineProperty(process, 'resourcesPath', { value: path.join(root, 'release/win-unpacked/resources') });
  }
  const loaded = new Promise(resolve => app.once('browser-window-created', (_event, created) => {
    window = created;
    // Keep this test window hidden and independent of the user's desktop.
    window.show = () => {};
    window.webContents.setBackgroundThrottling(false);
    window.webContents.on('console-message', event => {
      if (event.level === 'error') rendererErrors.push(event.message);
    });
    window.webContents.once('did-finish-load', resolve);
  }));
  require(packaged ? path.join(process.resourcesPath, 'app.asar/desktop/main.cjs') : '../desktop/main.cjs');
  await loaded;
  const evaluate = expression => window.webContents.executeJavaScript(expression, true);
  const waitFor = async expression => {
    const until = Date.now() + 15000;
    while (!await evaluate(expression)) {
      if (Date.now() > until) throw new Error(`Timed out: ${expression}`);
      await new Promise(resolve => setTimeout(resolve, 75));
    }
  };
  const test = async (name, action) => { await action(); results.push(name); console.log(`PASS ${name}`); };
  await waitFor("document.querySelector('[data-install-button]')?.disabled === false && document.querySelector('[data-preset-save]')?.disabled === false");
  await test('production entrypoint, secure preload and offline assets load', async () => {
    assert.equal(await evaluate("typeof window.require"), 'undefined');
    assert.equal((await evaluate('window.skinStudio.status()')).installed, false);
    assert.equal(await evaluate("document.querySelectorAll('[data-theme-choice]').length"), 10);
    await evaluate('document.fonts.ready.then(() => true)');
  });
  if (process.argv.includes('--screenshot')) {
    await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
    const png = await window.webContents.capturePage();
    await fs.mkdir(path.join(root, 'docs/images'), {recursive: true});
    await fs.writeFile(path.join(root, 'docs/images/studio.png'), png.toPNG());
  }
  await test('all ten theme choices update the draft', async () => {
    for (const id of await evaluate("[...document.querySelectorAll('[data-theme-choice]')].map(b => b.dataset.themeChoice)")) {
      await evaluate(`document.querySelector('[data-theme-choice="${id}"]').click()`);
      assert.equal(await evaluate("document.querySelector('[data-preview]').dataset.theme"), id);
    }
  });
  await test('themed repository foldout keeps viewport-sized geometry', async () => {
    const css = await fs.readFile(path.join(root, 'themes/core.css'), 'utf8');
    const geometry = await evaluate(`(() => {
      const style = document.createElement('style'); style.textContent = ${JSON.stringify(css)}; document.head.append(style);
      document.body.classList.add('theme-dark');
      const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none';
      host.innerHTML = '<div id="desktop-app-toolbar" style="height:50px"><div class="toolbar-dropdown" style="height:50px"><div id="foldout-container" style="position:fixed;top:80px;left:0;width:100%;height:calc(100% - 80px)"><div class="foldout">Repositories</div></div></div></div>';
      document.body.append(host);
      const rect = host.querySelector('#foldout-container').getBoundingClientRect();
      const result = {height:rect.height, top:rect.top, expected:innerHeight - 80};
      host.remove(); style.remove(); document.body.classList.remove('theme-dark'); return result;
    })()`);
    assert.equal(geometry.top, 80);
    assert.ok(Math.abs(geometry.height - geometry.expected) < 1, JSON.stringify(geometry));
  });
  const images = await Promise.all([0, 1, 2].map(i => sharp({create: {width: 24 + i * 12, height: 36 - i * 6, channels: 4, background: ['#ff87af', '#71d6ff', '#89b89e'][i]}}).gif().toBuffer()));
  await test('three decodable non-square GIFs, ordering and individual scale/placement', async () => {
    await evaluate(`(() => {
      const transfer = new DataTransfer();
      ${images.map((bytes, i) => `transfer.items.add(new File([Uint8Array.from(${JSON.stringify([...bytes])})], '${i}.gif', {type:'image/gif'}));`).join('\n')}
      const input = document.querySelector('#media-file'); input.files = transfer.files; input.dispatchEvent(new Event('change'));
      const rows = document.querySelectorAll('[data-companion-order] li');
      rows[0].querySelector('select').value = '230'; rows[0].querySelector('select').dispatchEvent(new Event('change'));
      const x = document.querySelector('[data-position-x="0"]'); x.value = '25'; x.dispatchEvent(new Event('input'));
      [...rows[0].querySelectorAll('button')].find(b => b.textContent === 'Later').click();
    })()`);
    await waitFor("[...document.querySelectorAll('[data-companion-handle]')].length === 3");
    assert.equal(await evaluate("document.querySelectorAll('[data-companion-order] li')[1].querySelector('select').value"), '230');
    assert.equal(await evaluate(`document.querySelector('[data-position-x="1"]').value`), '25');
  });
  await test('save preset and recover images/settings after renderer reload', async () => {
    await evaluate("document.querySelector('[data-preset-name]').value = 'Release smoke'; document.querySelector('[data-preset-save]').click()");
    await waitFor("document.querySelector('[data-preset-status]').textContent.startsWith('Saved')");
    const loadedAgain = new Promise(resolve => window.webContents.once('did-finish-load', resolve));
    window.reload(); await loadedAgain;
    await waitFor("document.querySelector('[data-preset-list]').options.length === 2 && document.querySelectorAll('[data-companion-order] li').length === 3");
    assert.equal(await evaluate("document.querySelectorAll('[data-companion-order] li')[1].querySelector('select').value"), '230');
    // Electron's native confirm is replaced only inside this disposable renderer.
    await evaluate("window.confirm = () => true; document.querySelector('[data-theme-choice=\"moon-jelly\"]').click(); const list = document.querySelector('[data-preset-list]'); list.selectedIndex = 1; list.dispatchEvent(new Event('change')); document.querySelector('[data-preset-load]').click()");
    await waitFor("document.querySelector('[data-preset-status]').textContent.startsWith('Loaded')");
    assert.equal(await evaluate("document.querySelector('[data-preview]').dataset.theme"), 'custom-lab');
  });
  await test('real IPC apply writes three GIFs and restore preserves exact original', async () => {
    // Submit through the visible form's production handler.
    await waitFor("document.querySelector('[data-install-button]').disabled === false");
    await evaluate("document.querySelector('[data-install-form]').requestSubmit()");
    await waitFor("document.querySelector('[data-form-status]').textContent.startsWith('Theme applied') && !document.querySelector('[data-install-button]').disabled");
    const css = await fs.readFile(stylesheet, 'utf8');
    assert.match(css, /THEME custom-lab/);
    assert.match(css, /--skin-companion-size-2: 230px/);
    assert.match(css, /--skin-companion-x-2: 25%/);
    const result = await evaluate('window.skinStudio.restore()'); assert.equal(result.ok, true);
    assert.equal(await fs.readFile(stylesheet, 'utf8'), original);
    assert.equal(result.removedAssets.length, 3);
  });
  await test('close/apply confirmation cancels safely, then closes and reopens', async () => {
    running = true; response = 0;
    assert.equal((await evaluate("window.skinStudio.apply({theme:'moon-jelly'}, [])")).ok, false);
    assert.equal(closed, 0); assert.equal(await fs.readFile(stylesheet, 'utf8'), original);
    response = 1;
    assert.equal((await evaluate("window.skinStudio.apply({theme:'moon-jelly'}, [])")).ok, true);
    assert.equal(closed, 1);
    assert.equal((await evaluate('window.skinStudio.reopen()')).ok, true); assert.equal(reopened, 1);
    assert.equal((await evaluate('window.skinStudio.restore()')).ok, true);
  });
  await test('deleting a saved preset preserves the draft', async () => {
    await evaluate("document.querySelector('[data-preset-delete]').click()");
    await waitFor("document.querySelector('[data-preset-status]').textContent.startsWith('Preset deleted')");
    assert.equal(await evaluate("document.querySelectorAll('[data-companion-order] li').length"), 3);
  });
  await test('invalid saved draft falls back without breaking companion controls', async () => {
    await evaluate("localStorage.setItem('skin-studio-settings', JSON.stringify({theme:'custom-lab', scales:{bad:true},positions:[null]}))");
    const loadedAgain = new Promise(resolve => window.webContents.once('did-finish-load', resolve));
    window.reload(); await loadedAgain;
    await waitFor("document.querySelectorAll('[data-companion-order] li').length === 3");
    assert.equal(await evaluate("document.querySelector('[data-companion-order] select').value"), '170');
  });
  await test('renderer reports no console errors', async () => assert.deepEqual(rendererErrors, []));
  await fs.writeFile(path.join(output, packaged ? 'packaged-smoke.json' : 'desktop-smoke.json'), JSON.stringify({date: new Date().toISOString(), packaged, platform: process.platform, electron: process.versions.electron, tests: results, fixture}, null, 2));
  console.log(`Passed ${results.length} desktop integration checks (${packaged ? 'packaged resources' : 'source'}). OS dialogs/processes were simulated.`);
  app.exit(0);
}
const timeout = setTimeout(() => { console.error('Desktop smoke test exceeded 90 seconds'); app.exit(1); }, 90000);
timeout.unref();
main().catch(error => { console.error(error); app.exit(1); });
