# Release notes and gates

## 0.2.0-beta.1

Status: draft prerelease. Windows packaging and automated verification are complete; do not publish until the required manual QA entries in [QA.md](QA.md), real-device macOS testing, and signing review are completed.

### Highlights

- Electron desktop app; Astro compiles static UI assets only, with no runtime Astro server.
- IPC-backed installer patches GitHub Desktop's `resources/app/renderer.css` and places companion resources alongside the app resources.
- Ten themes, including a configurable Custom Lab and a live, calibrated but simplified GitHub Desktop preview.
- Up to three PNG, JPEG, WebP, or animated GIF companions, with ordering, individual scale, and free placement.
- Windows and macOS packaging commands are provided; the macOS path is experimental.

### Known limitations

- The preview recreates the interface approximately. GitHub Desktop versions, window sizes, platform chrome, and user settings can affect the installed appearance.
- GitHub Desktop updates may replace patched files. Reinstalling the selected skin may be necessary.
- Patching resources inside a macOS app bundle invalidates its existing code signature. Expect Gatekeeper warnings or launch restrictions; signed and notarized release credentials are unavailable. Do not describe the macOS package as signed, notarized, or production-ready.
- macOS Intel and Apple silicon behavior has not been established until real-device QA is recorded.
- Local Windows installer packaging is a release gate and must be confirmed before distribution.
- The current local Windows artifacts are unsigned. SmartScreen and installer launch behavior must be checked on a clean Windows account before distribution.

### Build outputs

Run the package scripts from the repository root. Expected outputs are under `release/`. Check the actual files and install each target build on a clean test machine before publishing. Do not assume a successful build alone confirms installation, restoration, update handling, or runtime behavior.

### Publish gate

Before publishing, complete the applicable checklist in [QA.md](QA.md), record OS and app versions plus pass/fail and evidence, resolve blockers, and review the generated artifacts. Keep the release marked prerelease until that work is complete. No publishing action is part of this draft.
