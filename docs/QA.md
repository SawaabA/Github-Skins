# Verification record

Candidate: **0.2.0-beta.6** · Recorded: **2026-12-30**

This record reports the checks actually performed. Earlier beta records remain in Git history.

## Automated checks

| Check | Result | Scope |
| --- | --- | --- |
| Regression suite | PASS: 27 tests | Installer/discovery, all ten themes, media validation/order/size/placement, exact stylesheet restoration, conservative asset cleanup, offline protocol, storage transactions, lifecycle, malformed presets/markers, toolbar layout rules |
| Astro check/build | PASS: 0 errors, 0 warnings, 0 hints | Static production interface and icon generation |
| Isolated source desktop integration | PASS: 10 checks | Real Electron renderer, sandboxed preload, protocol, local storage, and production IPC handlers against a disposable installation |
| Packaged-resource desktop integration | PASS: same 10 checks | Loads production code from `app.asar` and its external themes/assets with the package's Electron version; OS actions simulated |
| Packaged-file comparison | PASS: 33 files and beta.6 version | Source/build, external themes/assets, MIT license, and both font license notices match unpacked Windows output |
| Windows packaging and hashes | PASS | Separate unsigned Setup/Portable executables generated; SHA256SUMS contains exactly the two beta.6 artifacts |
| Dependency lock synchronization | PASS | Previously floating fonts/TypeScript dependencies pinned; lock-only offline npm operation reported no vulnerabilities |

## Desktop integration details

Run `npm run test:desktop` on Windows after building. The harness creates a new
profile and fake GitHub Desktop installation beneath ignored `test-results/`.
It loads the production desktop entrypoint, exercises the renderer through
Electron's testing APIs, and leaves the existing user's Studio profile untouched.

Verified cases:

1. Offline page/assets and secure preload load; Node `require` is unavailable to the renderer.
2. All ten theme choices update the preview draft.
3. Three valid GIFs with different aspect ratios render; ordering, individual size, and position controls retain their values.
4. A named preset and copied GIF files survive renderer reload; loading it restores the saved draft.
5. Submitting the actual form calls production IPC and writes the theme/three GIFs into the fixture. Restore recovers the original stylesheet byte for byte and removes all three unchanged companion files.
6. Cancelling close/apply leaves the fixture unchanged; confirming exercises the graceful-close and reopen paths.
7. Deleting the saved preset preserves the current draft.
8. Malformed saved draft settings fall back safely without breaking companion controls.
9. The renderer emits no console errors, including font/content-policy failures.
10. A repository-foldout fixture with GitHub Desktop's nested fixed-position structure retains viewport-sized geometry under the shared theme CSS. This checks layout mechanics, not a real repository-picker interaction.

OS process detection/closing, native dialog responses, and reopening are stubbed.
The test cannot close or launch the user's actual GitHub Desktop. Valid images are
generated locally for testing; no external character assets are used.

`node scripts/launch.mjs scripts/smoke-desktop.cjs --packaged` repeats these cases
against `release/win-unpacked/resources/app.asar` and its external resources,
using the same Electron version as the package. This checks packaged contents;
it does not execute the NSIS Setup or Portable wrapper.

## Manual and platform checks still outstanding

| Case | Status |
| --- | --- |
| Beta.6 actual GitHub Desktop theme/GIF appearance and repository dropdown | NOT RUN; native desktop-control tools unavailable in this session |
| Exact preview comparison at matched dimensions | NOT ESTABLISHED; preview is a recreation |
| Setup installation/uninstallation on a fresh Windows account or machine | NOT RUN |
| Portable wrapper launch on a fresh Windows machine | NOT RUN |
| GitHub Desktop update/reapply behavior | NOT RUN for this candidate |
| Real Intel Mac theme/apply/restore/signature behavior | NOT RUN |
| Real Apple silicon Mac theme/apply/restore/signature behavior | NOT RUN |
| Signing/notarization | Unavailable; Windows builds unsigned, Mac support experimental |

The user prohibited use of their VirtualBox VM. It was not booted or changed.
The current installed GitHub Desktop skin and unrelated applications were not modified.

Earlier beta.2 testing on this account showed real theme/GIF rendering and
hash-exact Restore. Those historical checks do not certify beta.6's real-app UI.

## Release classification

**Windows beta candidate.** Keep the release marked prerelease and list the
remaining manual cases. A supported stable Windows/macOS release is not established
by these results. Actions remains disabled; builds were produced locally.
