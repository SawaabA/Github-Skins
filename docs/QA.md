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

Local UI smoke-test note: this managed Windows workspace blocks Electron's
AppContainer sandbox from traversing the project directory, producing an
`electron.exe` breakpoint before a window opens. This is an environment
permission failure, not a renderer or installer test result; verify the
packaged executable on a normal clean Windows account before release.

| Platform / case | Result (blank / pass / fail) | Version, notes, evidence |
| --- | --- | --- |
| Windows: package with `npm run package:win`; inspect expected installer and unpacked output in `release/` |  |  |
| Windows: install on a clean machine/account; launch Skin Studio |  |  |
| Windows: install a theme; confirm stylesheet/resources and GitHub Desktop launch |  |  |
| Windows: restore/uninstall; confirm original stylesheet is restored and companion resources are removed safely |  |  |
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
