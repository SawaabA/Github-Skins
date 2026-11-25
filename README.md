# GitHub Desktop Skin Reactor

Skin Studio is a local Electron app for choosing and installing visual themes for GitHub Desktop. Version `0.2.0-beta.1` is a prerelease: packaging and platform behavior still need hands-on verification. It modifies GitHub Desktop's installed renderer resources, so keep a backup and expect to reinstall a skin after GitHub Desktop updates.

## What’s included

- Ten themes: Ember Bloom, Violet Static, Acid Moss, Paper Signal, Hello Kitty Pop, Sakura Night, Mint Choco, Moon Jelly, Glass Prism, and Custom Lab.
- Custom Lab controls for colors, surfaces, glass strength, typography, corners, and gradient.
- Up to three PNG, JPEG, WebP, or animated GIF companions (12 MB each), with ordering, individual scale, and free placement in the workspace.
- A live calibrated preview. It is a simplified recreation of GitHub Desktop, not a pixel-perfect or guaranteed representation of the installed app.
- A Windows installer and a macOS package are intended build outputs. macOS remains experimental and requires testing on real Macs.

Astro is used only to compile the static UI. The desktop app runs from Electron; it does not start an Astro server. The installer communicates with the host through Electron IPC and applies the skin to GitHub Desktop's local `resources/app/renderer.css`.

## Build

Requires Node.js/npm and the platform build tools required by Electron Builder. From the repository root:

```powershell
npm.cmd install
npm.cmd run desktop
```

To package for the current platform or Windows, use `npm run package:win`; for macOS, use `npm run package:mac`. Build artifacts are written to `release/`. A macOS build made with the resource patch is experimental: patching packaged app resources invalidates the original code signature. Signed and notarized release credentials are not configured.

See [docs/RELEASE.md](docs/RELEASE.md) for release gates and [docs/QA.md](docs/QA.md) for the manual test checklist. Do not distribute a beta build as a supported release until the relevant platform checklist has been completed.

## Legacy PowerShell installer

`GitHubSkin.ps1` remains available for existing Windows workflows. For example:

```powershell
powershell -ExecutionPolicy Bypass -File .\GitHubSkin.ps1 -Action Install -Theme ember-bloom
powershell -ExecutionPolicy Bypass -File .\GitHubSkin.ps1 -Action Status
powershell -ExecutionPolicy Bypass -File .\GitHubSkin.ps1 -Action Uninstall
```

The desktop app is the primary interface. The PowerShell script is retained as a legacy path and may not expose every desktop feature.
