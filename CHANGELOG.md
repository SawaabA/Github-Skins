# Changelog

## 0.2.0-beta.6 — 2026-12-30

- Rewrite the README with an app screenshot, theme guide, setup, troubleshooting, and platform support.
- Add isolated Electron integration checks for GIF ordering/placement, preset reload persistence, IPC install/restore, and close/cancel/reopen flows.
- Validate saved drafts before restoring controls so malformed local data cannot break companion settings.
- Emit fonts as local files so the desktop content policy can load every bundled font.
- Pin floating dependencies and record Node requirements.
- Make packaging manual-only with one-day retention; keep Actions disabled.
- Scope checksums to the current version and remove obsolete design logs/unused glass styles.

## 0.2.0-beta.5 — 2026-11-28

- Prevent stale status responses from enabling buttons during native operations.
- Report storage transaction failures; preserve user edits during delayed draft loading.
- Reject malformed presets and stylesheet markers; recheck running state before Restore.
- Expand filesystem regressions to all ten themes and three companions.

## 0.2.0-beta.4 — 2026-11-27

- Add named local presets with images, controls, sizes, ordering, and placement.
- Remove toolbar backdrop filters that changed repository dropdown positioning.

## 0.2.0-beta.3 — 2026-11-27

- Add graceful Close & Apply confirmation and Reopen.
- Show selected versus installed themes; improve preview/background alignment.
- Theme picker controls and add packaged-file verification.

## 0.2.0-beta.2 — 2026-11-25

- Reject oversized companion byte arrays before traversing or copying them.
- Restore removes unchanged, hash-verified companions referenced by the removed theme; modified, unknown, and still-referenced files are preserved.
- Surface companion cleanup warnings in the desktop UI.
- Generate and upload SHA-256 checksums in each CI packaging job.
- Verified development UI launch outside the restricted execution sandbox with three saved companions. Packaged runtime, clean Windows, and real Mac validation remain outstanding.

## 0.2.0-beta.1 — 2026-11-25

First Electron desktop beta draft.

- Added an Electron desktop shell with IPC-based installation of themes into GitHub Desktop's local renderer stylesheet.
- Retained Astro as a static UI compiler; the desktop app does not run an Astro server.
- Expanded the studio to ten themes, including Custom Lab controls and live preview updates.
- Added support for up to three PNG, JPEG, WebP, or GIF companions, with per-file ordering, scale, and free placement.
- Added intended Windows and macOS packaging workflows. Packaging and platform QA remain release gates; macOS is experimental because modifying packaged resources invalidates its original signature.

This is a prerelease, not a statement that the installer or platform workflows have passed QA. See [docs/QA.md](docs/QA.md).
