const { app, BrowserWindow, ipcMain, protocol, net, session, dialog, Menu, shell } = require('electron');
const { closeBeforeApply } = require('./lifecycle.cjs');
const path = require('node:path');
const { createAssetHandler } = require('./assets.cjs');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

protocol.registerSchemesAsPrivileged([{ scheme: 'studio', privileges: {
  standard: true, secure: true, supportFetchAPI: true,
} }]);

const run = promisify(execFile);
let mainWindow;
let installer;
let busy = false;
const entryURL = 'studio://app/';
const resourceRoot = app.isPackaged ? process.resourcesPath : path.join(__dirname, '..');

async function githubIsRunning() {
  if (process.platform === 'win32') {
    const { stdout } = await run('tasklist.exe', ['/FI', 'IMAGENAME eq GitHubDesktop.exe', '/FO', 'CSV', '/NH'], { windowsHide: true });
    return stdout.toLowerCase().includes('"githubdesktop.exe"');
  }
  if (process.platform === 'darwin') {
    const { stdout } = await run('/bin/ps', ['-axo', 'comm=']);
    return stdout.split('\n').some(line => line.trim().endsWith('/GitHub Desktop.app/Contents/MacOS/GitHub Desktop'));
  }
  throw new Error('Skin Studio supports Windows and macOS only.');
}

function assertSender(event) {
  if (!mainWindow || event.sender !== mainWindow.webContents || event.senderFrame !== mainWindow.webContents.mainFrame || event.senderFrame.url.split('#')[0] !== entryURL) {
    throw new Error('This request did not originate from Skin Studio.');
  }
}

function handle(channel, action, mutation = false) {
  ipcMain.handle(channel, async (event, ...args) => {
    try {
      assertSender(event);
      if (mutation && busy) throw new Error('Another change is in progress. Please wait.');
      if (mutation) busy = true;
      try { return { ok: true, ...await action(...args) }; }
      finally { if (mutation) busy = false; }
    } catch (error) {
      return { ok: false, message: error.message || 'The operation could not be completed.' };
    }
  });
}

async function registerActions() {
  installer = await import('./installer.mjs');
  handle('skin:status', async () => {
    const installation = await installer.discoverInstallation();
    return { ...await installer.getStatus(installation), running: await githubIsRunning(), platform: process.platform,
      warning: process.platform === 'darwin' ? 'macOS theme installation is experimental: modifying the app bundle affects its code signature.' : undefined };
  });
  handle('skin:apply', async (settings, media) => {
    if (!settings || !Array.isArray(media) || media.length > 3) throw new Error('Invalid theme request.');
    const installation = await installer.discoverInstallation();
    if (process.platform === 'darwin') {
      const { response } = await dialog.showMessageBox(mainWindow, {
        type: 'warning', title: 'Experimental macOS theme support',
        message: 'Changing GitHub Desktop’s resources affects its code signature.',
        detail: 'macOS may refuse to launch the modified app. Skin Studio will not disable Gatekeeper or remove signatures. A backup is kept; restore the theme or reinstall official GitHub Desktop if needed.',
        buttons: ['Cancel', 'Apply theme'], defaultId: 0, cancelId: 0,
      });
      if (response !== 1) return { ok: false, message: 'No changes made.' };
    }
    const closed = await closeBeforeApply({
      isRunning: githubIsRunning,
      confirm: async () => (await dialog.showMessageBox(mainWindow, {
        type: 'question', title: 'Close GitHub Desktop & Apply',
        message: 'Close GitHub Desktop to apply this theme?',
        detail: 'Finish any Git operation first. Skin Studio will request a normal quit, never force-close the app. Your repositories stay unchanged. Use Reopen after applying.',
        buttons: ['Cancel', 'Close & Apply'], defaultId: 0, cancelId: 0,
      })).response === 1,
      requestClose: async () => {
        if (process.platform === 'win32') {
          await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "Get-Process -Name GitHubDesktop -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | ForEach-Object { [void]$_.CloseMainWindow() }"], { windowsHide: true, timeout: 15000 });
        } else {
          await run('/usr/bin/osascript', ['-e', 'tell application "GitHub Desktop" to quit'], { timeout: 15000 });
        }
      },
    });
    if (!closed) return { ok: false, message: 'Cancelled. Your installed theme is unchanged.' };
    const companions = media.map((item, index) => ({ name: item?.name, type: item?.type, bytes: item?.bytes,
      size: settings.sizes?.[index] ?? 170,
      x: settings.positions?.[index]?.x ?? [8, 50, 92][index],
      y: settings.positions?.[index]?.y ?? 88,
    }));
    const result = await installer.installTheme({ installation, settings, media: companions,
      themeRoot: path.join(resourceRoot, 'themes'),
      assetSource: path.join(resourceRoot, app.isPackaged ? 'assets' : 'public/assets', 'ember-bloom.png'),
    });
    return { ...result, message: 'Theme applied. Open GitHub Desktop and select Dark appearance to see it.' };
  }, true);
  handle('skin:reopen', async () => {
    const installation = await installer.discoverInstallation();
    const target = process.platform === 'win32' ? path.join(installation.appRoot, 'GitHubDesktop.exe') : installation.appRoot;
    const error = await shell.openPath(target);
    if (error) throw new Error(error);
    return { message: 'GitHub Desktop opened. Themes use its Dark appearance setting.' };
  }, true);
  handle('skin:restore', async () => {
    if (await githubIsRunning()) throw new Error('Quit GitHub Desktop before restoring its original appearance.');
    const installation = await installer.discoverInstallation();
    const { response } = await dialog.showMessageBox(mainWindow, {
      type: 'question', title: 'Restore GitHub Desktop', message: 'Remove the installed Skin Studio theme?',
      detail: 'Your repositories and saved studio settings stay in place.',
      buttons: ['Cancel', 'Restore appearance'], defaultId: 0, cancelId: 0,
    });
    if (response !== 1) return { ok: false, message: 'No changes made.' };
    if (await githubIsRunning()) throw new Error('GitHub Desktop reopened while confirming Restore. Quit it and try again. No theme was changed.');
    const result = await installer.uninstallTheme(installation);
    return { ...result, message: `Original appearance restored. Reopen GitHub Desktop.${result.warnings?.length ? ' ' + result.warnings.join(' ') : ''}` };
  }, true);
}

function createWindow() {
  mainWindow = new BrowserWindow({ width: 1440, height: 940, minWidth: 960, minHeight: 700,
    title: 'Skin Studio', backgroundColor: '#0c1018', show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true,
      nodeIntegration: false, sandbox: true, webSecurity: true },
  });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, url) => { if (url.split('#')[0] !== entryURL) event.preventDefault(); });
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; });
  mainWindow.loadURL(entryURL);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus(); } });
  app.whenReady().then(async () => {
    const root = path.resolve(__dirname, '../dist');
    protocol.handle('studio', createAssetHandler(root, url => net.fetch(url)));
    session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
    session.defaultSession.setPermissionCheckHandler(() => false);
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
      { role: 'editMenu' }, { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' }] },
    ]));
    await registerActions();
    createWindow();
    app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
  }).catch(error => { dialog.showErrorBox('Skin Studio could not start', error.message); app.quit(); });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
