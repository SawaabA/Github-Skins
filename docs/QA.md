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

### Packaged Windows follow-up — 2026-11-26

Tested local `Skin-Studio-0.2.0-beta.2-win-x64-Portable.exe` on the existing
Windows account with GitHub Desktop 3.7.0 (not a clean-machine test).

- PASS: packaged UI launches, detects GitHub Desktop and loads three saved GIFs.
- PASS: Apply refuses while GitHub Desktop is running, with a quit-first message.
- PASS: after closing GitHub Desktop, Apply installs Ember Bloom and three GIFs;
  reopening GitHub Desktop displays the theme colors and all three companions.
  Sizes were 110/170/170 px; positions were (0,95), (52,100), (100,100).
- PASS: packaged Restore confirmation completes. The restored renderer.css and
  original backup both have SHA-256
  `834179CCEDE46108558854807CB2A3A2E84EDE2267BCA56C5019E2CFE93BD361`.
  The asset directory retains only ember-bloom.png; the three generated GIF
  copies were removed, while the studio's saved media remains available.
- FAIL (exact preview parity): comparison at 1204 x 827 shows Ember Bloom's
  image background in the preview but not the installed app. Companion placement
  appears close after calibration, but layout/text/icon differences remain.
  This is a visual comparison, not a pixel-difference measurement. The installed
  branch name differs from the preview's static example, and the preview omits
  GitHub Desktop's empty-state illustration and some controls.
- Still unverified: changing order/scale/drag controls through all cases,
  all other themes and Custom Lab, Setup installation, clean Windows, actual
  Mac execution/signatures, and signing/notarization.

Do not promote this build as having exact preview parity or complete Windows QA.

### Beta.3 workflow and theme fixes — 2026-11-26

- Added confirmed graceful close-and-apply with a bounded shutdown wait. Cancellation
  and timeout leave the theme unchanged; no forced process termination is used.
- Added Reopen and separate selected/installed theme labels. Draft edits remain
  distinct from the installed theme, even when the preset names match.
- Removed the opaque chrome background that obscured Ember Bloom's image layer.
- Added explicit repository/branch foldout surfaces, selected-row text, and filter
  styling. This addresses the Current repository picker theme gap.
- Automated verification: 16 tests pass, including four graceful-shutdown cases;
  Astro check reports no errors, warnings, or hints.
- Windows beta.3 Setup and Portable packages built successfully (unsigned, local
  compression level 3). `scripts/verify-package.mjs` confirms 29 bundled files
  and version match the final source; release checksums were regenerated.
- New GUI verification is BLOCKED: computer-use lost its native pipe connection
  (`The system cannot find the file specified`) and remained unavailable after reset.
  Do not count the earlier beta.2 GUI tests as verification of beta.3.
- Setup installation/uninstallation and clean-machine testing remain NOT RUN.
  An existing powered-off Windows 11 VirtualBox VM was found, without snapshots;
  permission to snapshot/boot it was refused. Do not touch this VM. Its cleanliness is not established.
- Exact pixel parity, macOS runtime/signature testing, and signed distribution
  remain unverified. No final release has been published.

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

### Beta.4 follow-up (2026-11-27)

- Repository dropdown root cause identified in installed GitHub Desktop 3.7.0 renderer code:
  `#foldout-container` is fixed-positioned but nested inside `.toolbar-dropdown`.
  Its height is `calc(100% - <toolbar-bottom>px)`. Skin backdrop filters on that
  element and its toolbar ancestor create a containing block smaller than the
  viewport. Removed those filters; retained colors. Added a CSS regression test.
- Installed Hello Kitty skin was still missing the earlier beta.3 foldout rules.
  This change is not applied to the user's installation automatically.
- Saved presets implemented with IndexedDB, transaction-completion checks, local
  image copies, validation, and load/delete confirmation. No automatic install.
- Automated tests: 20 pass. Astro check: zero errors/warnings/hints; static build passes.
- Windows beta.4 Setup and Portable built unsigned; SHA256SUMS regenerated.
  Package source comparison verifies 29 files and beta.4 version in win-unpacked.
  This does not verify installer execution or GUI behavior.
- Actual dropdown click, saved preset UI/restart persistence, precise preview
  comparison, Setup install/uninstall, and clean-machine tests: NOT RUN for beta.4.
  Native desktop control remains disconnected. Do not treat source-level tests as GUI verification.
- Current Mac build/runtime/signature tests remain pending; no signing credentials
  or real Mac are available. Mac support remains experimental, not release-ready.

### Beta.5 audit (2026-11-28)

- Fixed stale native-status responses and button re-enabling during operations;
  background status refresh no longer overwrites operation result messages.
- Draft and preset writes now share a transaction-completion helper that reports
  quota/abort failures. A delayed startup draft read cannot resurrect media after
  the user edits/removes it. Apply snapshots positions before reading image bytes.
- Reject empty uploads, sparse preset data, orphan/reversed/duplicate stylesheet
  end markers. Restore rechecks whether GitHub Desktop reopened during confirmation.
- Added all-ten-theme simulated install/restore coverage with three distinct GIF
  header fixtures, ordering, sizes, positions, companion cleanup, and original-byte
  restoration. These are filesystem tests, not decoded-image or visual tests.
- 27 automated tests pass. Native desktop-control connection still unavailable;
  actual dropdown, preset persistence UI, Setup, clean Windows, preview parity,
  and real Mac runtime/signature verification are still outstanding.
- Final build: zero Astro errors/warnings/hints. Windows beta.5 Setup and Portable
  built unsigned; checksums regenerated; 29 packaged files and version match source.
- User's VM and current GitHub Desktop skin were not touched. No release published.

Release decision: ____________________  Reviewer: ____________________  Date: ____________________

Do not mark a platform ready based on packaging alone. The macOS package is experimental while it modifies signed app resources, and signing/notarization credentials are not available.
