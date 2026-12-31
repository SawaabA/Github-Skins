<div align="center">

# Skin Studio

### GitHub Desktop, with a little more personality.

Glass, color, custom palettes, and a few GIF companions.<br />
A local desktop app for making your everyday workspace feel like yours.

[Releases](https://github.com/SawaabA/Github-Skins/releases) · [Getting started](#make-it-yours) · [Development](#development) · [Report an issue](https://github.com/SawaabA/Github-Skins/issues)

![Release](https://img.shields.io/badge/release-0.2.0--beta.6-c5e4ae?style=flat-square&labelColor=191e20)
![Windows](https://img.shields.io/badge/Windows-x64-87bfe5?style=flat-square&labelColor=191e20)
![macOS](https://img.shields.io/badge/macOS-experimental-eebbd0?style=flat-square&labelColor=191e20)
![License](https://img.shields.io/badge/license-MIT-c5e4ae?style=flat-square&labelColor=191e20)

<img src="docs/images/studio.png" alt="Skin Studio showing Ember Bloom, its live workspace preview, and saved preset controls" width="1440" />

*The actual Skin Studio interface, captured with a disposable test installation.*

</div>

## A small studio for your desktop

Start with a theme, tune the details, and put your favorite images where you want them. Skin Studio runs offline and keeps your presets on your computer. You do not need an account, a hosted website, or a running development server.

- **Ten starting points.** Nine distinct themes plus Custom Lab, from smoked orange glass to candy pink and deep ocean blue.
- **Your palette.** Customize surface, accent and text colors, gradient direction, glass strength, corners, and fonts.
- **Three companions.** Add animated GIFs, PNGs, JPEGs, or WebP images. Change their order and individual size; drag the numbered markers or use the position sliders.
- **Saved setups.** Keep up to 20 named presets with image copies, colors, sizes, ordering, placement, and preview dimensions. Loading updates your draft; Apply installs it.
- **A live workspace.** Resize the preview to help compose your theme. Selected and Installed labels distinguish your draft from the current installation.
- **A way back.** Apply keeps a stylesheet backup. Restore recovers the original appearance and removes unchanged companion files belonging to the installed skin.

## Make it yours

1. Install [GitHub Desktop](https://desktop.github.com/) and open it once. Select **Dark** appearance in Options/Settings. All skins use that mode, including light pink and paper themes.
2. Download Skin Studio from [Releases](https://github.com/SawaabA/Github-Skins/releases). Choose **Setup.exe** for a regular Windows installation or **Portable.exe** to launch without the installer. Both use a local app profile for saved presets.
3. Choose a theme. Select **Custom Lab** to create your own colors and styling.
4. Optionally add one to three images, up to **12 MB each**. Reorder them, choose a size for each, and place them in the preview.
5. Click **Apply to GitHub Desktop**. If GitHub Desktop is open, finish any Git operation and confirm **Close & Apply** when asked. Studio requests a normal quit.
6. Click **Reopen GitHub Desktop** to see your theme.

To undo the skin, quit GitHub Desktop and click **Restore original appearance**. Your Studio draft and saved presets stay available.

### Choose your atmosphere

| Theme | Feel |
| --- | --- |
| Ember Bloom | Mineral orange, charcoal, and smoked glass |
| Violet Static | Electric violet with cool, quiet panels |
| Acid Moss | Olive surfaces with sharp chartreuse accents |
| Paper Signal | Light paper, dark ink, and red controls |
| Hello Kitty Pop | Milk white and candy pink |
| Sakura Night | Midnight plum and cherry-blossom highlights |
| Mint Choco | Dark cocoa with fresh mint accents |
| Moon Jelly | Deep ocean blue and luminous aqua |
| Glass Prism | Graphite glass with an ice-blue accent |
| Custom Lab | Your colors, gradient, font, glass, and corners |

Character artwork and GIFs are supplied by you; no Hello Kitty artwork is bundled.

## Compatibility and beta status

**Current candidate: `0.2.0-beta.6`.** Windows packages are unsigned. Review the source and download from this repository; Windows may display a publisher or reputation warning.

| Platform | Status |
| --- | --- |
| Windows x64 | Setup and Portable packaging supported. Automated desktop tests exercise the renderer, storage, and IPC against a disposable installation. Clean-machine and current real-installation visual testing remain outstanding. |
| macOS Intel / Apple silicon | Build configuration provided. Theme installation is experimental; real-Mac runtime/signature testing is outstanding. Modifying GitHub Desktop's bundle can invalidate its signature. |
| Linux | Unsupported. |

Skin Studio targets the editable renderer layout used by GitHub Desktop **3.7.x**. It refuses installations whose renderer resources are compressed into `app.asar`. GitHub Desktop updates may replace a skin or change the layout; you may need to apply it again.

The preview is a calibrated recreation. It helps with colors and companion placement, but window chrome, controls, platform fonts, and GitHub Desktop versions can differ from the real app. See the [verification record](docs/QA.md) and [release notes](docs/RELEASE.md) for testing scope.

## If something looks wrong

| Symptom | Try this |
| --- | --- |
| Theme applied, but appearance is unchanged | Confirm GitHub Desktop uses **Dark** appearance, then close and reopen it. Check Studio's **Installed** label. |
| Apply says GitHub Desktop is still running | Finish pending Git operations or dialogs, quit fully, and retry Apply. |
| Repository picker is missing after an older beta | Reapply the theme using this release and reopen. Toolbar blur that constrained the picker was removed in beta.4. |
| Permission denied | Quit GitHub Desktop and retry. Check that your account can write to its installation resources. |
| Theme disappears after an update | Apply your saved setup to the new GitHub Desktop installation. |
| macOS reports an app/signature problem | Restore the original appearance; if needed, reinstall official GitHub Desktop. Mac support remains experimental. |
| Local image storage is unavailable | Keep the session open, free local disk space if needed, and retry saving. A session preview does not guarantee a persisted preset. |

When [reporting a bug](https://github.com/SawaabA/Github-Skins/issues), include your OS, GitHub Desktop version, Skin Studio version, selected theme, and reproduction steps. Remove private repository names from screenshots.

## Development

Use **Node.js 22.23.4 or newer**; development dependencies pin Node 22.23.5. Install using the lockfile:

```sh
npm ci
npm test
npm run build
npm run desktop
```

On Windows PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`.

Astro compiles the static interface. Electron loads it through a local `studio://` protocol, with a sandboxed preload exposing a narrow set of IPC operations. The installer validates settings and image signatures, patches local `renderer.css`, and stores companions beside the app resources. Skin Studio requires no GitHub credentials.

| Command | Purpose |
| --- | --- |
| `npm test` | Installer, restore, validation, protocol, storage, and lifecycle regressions |
| `npm run build` | Astro diagnostics, static UI, and generated application icons |
| `npm run test:desktop` | Windows renderer/IPC/preset checks with an isolated installation and profile |
| `npm run package:win` | Separate Windows x64 Setup and Portable executables |
| `npm run package:mac` | Intel and Apple silicon DMG/ZIP outputs; run on a Mac |
| `npm run verify:package` | Compare Windows unpacked files with the current source/build |
| `npm run checksums` | SHA-256 hashes for the current version's executables, DMGs, and ZIPs |

Build output is excluded from Git in `release/`. Desktop tests retain their disposable profiles, fixtures, and results in ignored `test-results/`. Their OS process control and dialogs are simulated; they never patch your installed GitHub Desktop.

GitHub Actions is **manual-only**, with one-day artifact retention when explicitly enabled and dispatched. The repository's Actions setting is currently disabled. Local builds require no Actions storage.

### Project layout

```text
desktop/        Electron shell, IPC, installer, offline asset handling
src/            Theme studio interface and preset storage
themes/         Shared GitHub Desktop styles and theme palettes
public/assets/  Bundled Ember Bloom background
scripts/        Build, integration checks, package verification, checksums
tests/          Automated regressions
docs/           Release notes, verification record, screenshots
```

The original [PowerShell installer](GitHubSkin.ps1) is retained for existing Windows users as a legacy workflow. The Electron app is the primary interface. `base.css` and `tokens.css` are actively used by the Studio UI.

## License and credits

[MIT](LICENSE) · Built by [SawaabA](https://github.com/SawaabA), with Electron, Astro, Manrope, and Syne.

Manrope and Syne are distributed under the SIL Open Font License 1.1. Their copyright/license notices ship in the application's `licenses/` directory alongside the Skin Studio MIT license. Electron's distribution includes its own license notices.

Skin Studio is an independent project and is not affiliated with GitHub or Sanrio. Product and character names belong to their respective owners. Use images and GIFs you have permission to use.
