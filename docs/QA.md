# Manual QA checklist

Record results for each target separately. Leave a result blank until a person has run the case on the stated build and platform. For failures, note the exact steps, versions, and relevant logs or screenshots.

Build/version: ____________________  Tester: ____________________  Date: ____________________

## Automated verification

Recorded on 2026-11-25 for `0.2.0-beta.1`:

- `npm run build`: pass; Astro diagnostics reported 0 errors, 0 warnings, and 0 hints.
- `npm test`: pass; 11 tests passed, 0 failed.
- `npm audit --omit=dev`: pass; 0 vulnerabilities reported.
- `npm run package:win`: pass; distinct Setup and Portable x64 artifacts generated.
- `node scripts/checksums.mjs`: pass; SHA-256 checksums generated for both Windows artifacts.

These checks do not replace the manual platform and clean-machine cases below.

Local UI smoke-test failed: Electron logged sandbox directory access and
profile permission errors, then crashed before opening a window. An environment
permission issue is suspected, but the cause is not isolated and the packaged
application has not passed a launch test. Verify on a clean Windows account.

Follow-up: launching `node scripts/launch.mjs` outside the restricted command
sandbox succeeded. The UI rendered, detected GitHub Desktop 3.7.0 through IPC,
and restored three saved GIF companions in the preview. This verifies the
development launch on this account only; packaged and clean-machine tests remain
outstanding. No sandbox-disabling application change was needed.

Installer follow-up: 12 automated tests pass, including early oversized-array
rejection and conservative companion cleanup. CI now generates and uploads
SHA256SUMS.txt with each platform's artifacts. Older local beta executables do
not contain these follow-up source changes until rebuilt.

Beta.2 follow-up: both local Windows targets built successfully; packaged
installer.mjs and main.cjs match the current source byte-for-byte. Local checksums
were regenerated. Intel and Apple Silicon Mac CI jobs passed tests, static build,
package creation, checksum generation, and artifact upload in
https://github.com/SawaabA/Github-Skins/actions/runs/45723167264.
This is build verification on Mac runners, not interactive Mac theme testing.

| Platform / case | Result (blank / pass / fail) | Version, notes, evidence |
| --- | --- | --- |
| Windows: package with `npm run package:win`; inspect expected installer and unpacked output in `release/` |  |  |
| Windows: install on a clean machine/account; launch Skin Studio |  |  |
| Windows: install a theme; confirm stylesheet/resources and GitHub Desktop launch |  |  |
| Windows: restore/uninstall; confirm original stylesheet is restored and hash-verified companions referenced by the removed theme are deleted; modified, unknown, and still-referenced assets are preserved |  |  |
| Windows: repeat install/restore and test after a GitHub Desktop update or version change |  |  |
| Themes: select each of the nine presets and Custom Lab; verify UI updates and installation targets the selected theme |  |  |
| Custom Lab: change every supported color, gradient, typography, corner, and glass control; verify live preview and installed CSS |  |  |
| GIF companions: add one, two, and three valid GIFs; verify animation in preview and installed app |  |  |
| Companion controls: verify ordering, each size/scale, and free placement; restart GitHub Desktop and check persistence |  |  |
| Companion files: verify PNG, JPEG, WebP, and GIF; reject unsupported files and files above 12 MB each |  |  |
| Preview: compare with the actual GitHub Desktop window at calibrated dimensions; document differences (preview is an approximation) |  |  |
| macOS Intel: build/package, install, launch, install/restore a theme, and check Gatekeeper/signature behavior on a real Intel Mac |  |  |
| macOS Apple silicon: build/package, install, launch, install/restore a theme, and check Gatekeeper/signature behavior on a real Apple silicon Mac |  |  |
| macOS: confirm the resource patch's signature impact and document any launch warnings or required user steps |  |  |

Release decision: ____________________  Reviewer: ____________________  Date: ____________________

Do not mark a platform ready based on packaging alone. The macOS package is experimental while it modifies signed app resources, and signing/notarization credentials are not available.
