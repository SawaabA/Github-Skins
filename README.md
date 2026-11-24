# GitHub Desktop Skin Reactor

A local Astro studio for previewing and installing custom GitHub Desktop skins. Pick one of four visual systems, add an optional image or animated GIF, tune its placement, and install the result without manually editing GitHub Desktop files.

## Included skins

- **Ember Bloom** — smoked glass over an original mineral-orange artwork.
- **Violet Static** — cool violet glass with a restrained electric signal.
- **Acid Moss** — dense olive surfaces with a chartreuse accent.
- **Paper Signal** — a bright editorial skin built from paper, ink, and red.
- **Hello Kitty Pop** — milk-white panels, candy pink controls, and a red bow signal.
- **Sakura Night** — midnight plum with cherry-blossom highlights.
- **Mint Choco** — dark cocoa with a fresh mint accent.
- **Moon Jelly** — deep ocean glass with luminous aqua controls.
- **Glass Prism** — layered translucent graphite glass with an ice-blue signal.
- **Custom Lab** — choose your own canvas, surface, accent, and glass strength.

Custom Lab also controls text color, gradient start and end colors, gradient direction, font family, and corner style. Its preview updates live before installation.

## Run the studio

```powershell
npm.cmd install
$env:ASTRO_TELEMETRY_DISABLED='1'
npm.cmd run dev
```

Open <http://127.0.0.1:4321>. The server binds to localhost only.

The companion layer accepts up to three PNG, JPEG, WebP, or animated GIF files, each up to 12 MB. It arranges them from left to right in the lower open workspace. Ordering controls choose exactly which file appears first, second, and third, and every file has its own Small, Medium, Large, or Extra large scale. The installer backs up GitHub Desktop's renderer stylesheet, applies the selected skin, and copies custom media into a local assets folder. Restart GitHub Desktop after installing and use its dark appearance for the dark skins.

## PowerShell installer

Install directly from a terminal:

```powershell
powershell -ExecutionPolicy Bypass -File .\GitHubSkin.ps1 -Action Install -Theme ember-bloom
```

With your own image or GIF:

```powershell
powershell -ExecutionPolicy Bypass -File .\GitHubSkin.ps1 -Action Install -Theme hello-kitty-pop -MediaPath1 "C:\path\to\character-1.gif" -MediaPath2 "C:\path\to\character-2.gif" -MediaSize1 170 -MediaSize2 230
```

Other commands:

```powershell
powershell -ExecutionPolicy Bypass -File .\GitHubSkin.ps1 -Action Status
powershell -ExecutionPolicy Bypass -File .\GitHubSkin.ps1 -Action Uninstall
```

Theme IDs: `ember-bloom`, `violet-static`, `acid-moss`, `paper-signal`, `hello-kitty-pop`, `sakura-night`, `mint-choco`, `moon-jelly`, `glass-prism`, and `custom-lab`.

## Updating GitHub Desktop

GitHub Desktop updates replace its bundled renderer files. If a skin disappears after an update, open the studio and install it again. The script automatically targets the newest installed GitHub Desktop version and creates a backup before patching.

## Development note

This project is pinned to Astro 6 because the current machine uses Node 22.13.1. Keep the studio local. Before exposing it on a network, upgrade Node to at least 22.23.4, move to Astro 7, and re-run `npm audit`; the Astro 6 dependency tree currently reports three advisories.
