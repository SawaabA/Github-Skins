# GitHub Desktop Glass

A reversible glassmorphism skin for GitHub Desktop on Windows.

The skin gives the dark theme translucent panels, soft violet and cyan light,
subtle borders, rounded controls, and calmer diff colors. It only changes
GitHub Desktop's `renderer.css`; it does not touch repositories, Git settings,
credentials, or account data.

## Install

1. Close GitHub Desktop.
2. Open PowerShell in this folder.
3. Run:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\GitHubSkin.ps1 -Action Install
   ```

4. Open GitHub Desktop and select **File > Options > Appearance > Dark**.

The installer finds the newest installed version of GitHub Desktop and creates
an untouched backup beside its stylesheet before applying the skin.

## Check or remove

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\GitHubSkin.ps1 -Action Status
powershell -NoProfile -ExecutionPolicy Bypass -File .\GitHubSkin.ps1 -Action Uninstall
```

## After a GitHub Desktop update

Updates install into a new version folder, so the skin may disappear. Close the
app and run the install command again. The script will automatically target the
newest version.

## Notes

- This is an unofficial visual modification and is not endorsed by GitHub.
- The effect is contained inside the app window. GitHub Desktop does not expose
  native Windows backdrop materials, so the skin simulates depth with layered
  translucency and blur.
- `-Force` allows patching while GitHub Desktop is open, but a full restart is
  still required before the new style appears.

