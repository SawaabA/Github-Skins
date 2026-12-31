# Skin Studio 0.2.0-beta.6

Release candidate prepared on **2026-12-30**. Distribution remains a **prerelease**.

## Included

- Ten visual starting points, including Custom Lab.
- Three GIF/image companions with ordering, individual size, and free placement.
- Twenty device-local saved presets with companion files and settings.
- Close-and-apply confirmation, Reopen, selected/installed labels, and original-appearance restoration.
- Windows x64 Setup and Portable packages, with SHA-256 checksums.
- A rewritten README with an actual app screenshot and setup/troubleshooting guidance.

## Changes in this candidate

- Recover from malformed saved drafts before changing live controls.
- Emit fonts as local assets instead of data URLs blocked by the desktop content policy.
- Add isolated Electron integration checks for rendering, storage, and IPC, including preset persistence after reload and install/restore with three valid GIFs.
- Pin floating font/TypeScript dependencies and record the Node requirement.
- Make packaging Actions manual-only; reduce optional artifact retention to one day.
- Generate checksums only for the current version, excluding older local betas.
- Remove unused glass styles and obsolete design logs. Retain the legacy PowerShell installer and actively imported root styles.

## Verification and limitations

The [QA record](QA.md) distinguishes filesystem, isolated desktop, packaged-resource, and hands-on tests. Disposable-installation tests do not establish every real GitHub Desktop layout is correct.

- Windows packages are unsigned. Clean-machine Setup install/uninstall and current real-installation visual verification remain outstanding.
- The preview is a calibrated approximation of GitHub Desktop.
- macOS is experimental. No real Intel/Apple silicon Mac or signing/notarization credentials were available. Mac packages are excluded from this Windows candidate; build configuration remains available.
- Modifying a Mac app bundle can invalidate its signature. Skin Studio does not disable Gatekeeper or remove signatures.
- Compressed `app.asar` resources are unsupported. GitHub Desktop updates may require reapplying or adapting the theme.

## Reproduce the Windows release

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run test:desktop
npm.cmd run package:win
npm.cmd run verify:package
node scripts/launch.mjs scripts/smoke-desktop.cjs --packaged
npm.cmd run checksums
```

Expected upload files:

- `Skin-Studio-0.2.0-beta.6-win-x64-Setup.exe`
- `Skin-Studio-0.2.0-beta.6-win-x64-Portable.exe`
- `SHA256SUMS.txt`

Verify a download using `Get-FileHash <downloaded-file> -Algorithm SHA256` in PowerShell and compare it with its entry in `SHA256SUMS.txt`.

Actions remains disabled. Preparing a release from these local outputs requires no workflow artifacts or Actions storage.
