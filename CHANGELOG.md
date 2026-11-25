# Changelog

## 0.2.0-beta.1 — 2026-11-25

First Electron desktop beta draft.

- Added an Electron desktop shell with IPC-based installation of themes into GitHub Desktop's local renderer stylesheet.
- Retained Astro as a static UI compiler; the desktop app does not run an Astro server.
- Expanded the studio to ten themes, including Custom Lab controls and live preview updates.
- Added support for up to three PNG, JPEG, WebP, or GIF companions, with per-file ordering, scale, and free placement.
- Added intended Windows and macOS packaging workflows. Packaging and platform QA remain release gates; macOS is experimental because modifying packaged resources invalidates its original signature.

This is a prerelease, not a statement that the installer or platform workflows have passed QA. See [docs/QA.md](docs/QA.md).
