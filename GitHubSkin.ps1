[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [ValidateSet('Install', 'Uninstall', 'Status')]
    [string]$Action = 'Install',

    [ValidateSet('ember-bloom', 'violet-static', 'acid-moss', 'paper-signal', 'hello-kitty-pop', 'sakura-night', 'mint-choco', 'moon-jelly', 'glass-prism', 'custom-lab')]
    [string]$Theme = 'ember-bloom',

    [ValidateRange(80, 320)]
    [int]$MediaSize1 = 170,

    [ValidateRange(80, 320)]
    [int]$MediaSize2 = 170,

    [ValidateRange(80, 320)]
    [int]$MediaSize3 = 170,

    [ValidateRange(0, 100)]
    [int]$MediaX1 = 8,

    [ValidateRange(0, 100)]
    [int]$MediaY1 = 88,

    [ValidateRange(0, 100)]
    [int]$MediaX2 = 50,

    [ValidateRange(0, 100)]
    [int]$MediaY2 = 88,

    [ValidateRange(0, 100)]
    [int]$MediaX3 = 92,

    [ValidateRange(0, 100)]
    [int]$MediaY3 = 88,

    [string]$MediaPath1,

    [string]$MediaPath2,

    [string]$MediaPath3,

    [ValidatePattern('^#[0-9A-Fa-f]{6}$')]
    [string]$CustomCanvas = '#111827',

    [ValidatePattern('^#[0-9A-Fa-f]{6}$')]
    [string]$CustomSurface = '#243244',

    [ValidatePattern('^#[0-9A-Fa-f]{6}$')]
    [string]$CustomAccent = '#71d6ff',

    [ValidatePattern('^#[0-9A-Fa-f]{6}$')]
    [string]$CustomText = '#f2fbff',

    [ValidatePattern('^#[0-9A-Fa-f]{6}$')]
    [string]$GradientStart = '#111827',

    [ValidatePattern('^#[0-9A-Fa-f]{6}$')]
    [string]$GradientEnd = '#253b55',

    [ValidateSet('down', 'diagonal', 'across', 'radial')]
    [string]$GradientDirection = 'diagonal',

    [ValidateSet('soft', 'medium', 'strong')]
    [string]$CustomGlass = 'medium',

    [ValidateSet('square', 'soft', 'round', 'bubble')]
    [string]$CustomCorners = 'round',

    [ValidateSet('system', 'rounded', 'serif', 'mono')]
    [string]$CustomFont = 'system',

    [switch]$Force
)

$ErrorActionPreference = 'Stop'
$MarkerBegin = '/* GITHUB-DESKTOP-SKIN:BEGIN */'
$MarkerEnd = '/* GITHUB-DESKTOP-SKIN:END */'
$LegacyMarkerBegin = '/* GITHUB-DESKTOP-GLASS:BEGIN */'
$LegacyMarkerEnd = '/* GITHUB-DESKTOP-GLASS:END */'
$Utf8NoBom = [System.Text.UTF8Encoding]::new($false)

function Get-GitHubDesktopInstall {
    $installRoot = Join-Path $env:LOCALAPPDATA 'GitHubDesktop'
    if (-not (Test-Path -LiteralPath $installRoot -PathType Container)) {
        throw "GitHub Desktop was not found in '$installRoot'."
    }

    $candidates = Get-ChildItem -LiteralPath $installRoot -Directory -Filter 'app-*' |
        ForEach-Object {
            $versionText = $_.Name.Substring(4)
            $version = $null
            if ([version]::TryParse($versionText, [ref]$version)) {
                $stylePath = Join-Path $_.FullName 'resources\app\renderer.css'
                if (Test-Path -LiteralPath $stylePath -PathType Leaf) {
                    [pscustomobject]@{
                        Version = $version
                        Root = $_.FullName
                        ResourceRoot = Split-Path -Parent $stylePath
                        StylePath = $stylePath
                    }
                }
            }
        } |
        Sort-Object Version -Descending

    $latest = $candidates | Select-Object -First 1
    if ($null -eq $latest) {
        throw 'No patchable GitHub Desktop installation was found.'
    }
    return $latest
}

function Remove-MarkedBlock {
    param(
        [Parameter(Mandatory)][string]$Content,
        [Parameter(Mandatory)][string]$Begin,
        [Parameter(Mandatory)][string]$End
    )

    $start = $Content.IndexOf($Begin, [StringComparison]::Ordinal)
    if ($start -lt 0) { return $Content }
    $finish = $Content.IndexOf($End, $start, [StringComparison]::Ordinal)
    if ($finish -lt 0) {
        throw "The skin marker '$Begin' exists, but its end marker is missing. Refusing to rewrite the stylesheet."
    }
    $finish += $End.Length
    $before = $Content.Substring(0, $start).TrimEnd("`r", "`n")
    $after = $Content.Substring($finish).TrimStart("`r", "`n")
    if ($after.Length -eq 0) { return $before }
    return "$before`r`n$after"
}

function Remove-AllSkinBlocks {
    param([Parameter(Mandatory)][string]$Content)
    $withoutCurrent = Remove-MarkedBlock -Content $Content -Begin $MarkerBegin -End $MarkerEnd
    return Remove-MarkedBlock -Content $withoutCurrent -Begin $LegacyMarkerBegin -End $LegacyMarkerEnd
}

$install = Get-GitHubDesktopInstall
$stylePath = $install.StylePath
$backupPath = "$stylePath.github-skins-backup"
$themePath = Join-Path $PSScriptRoot "themes\$Theme.css"
$corePath = Join-Path $PSScriptRoot 'themes\core.css'
$sourceAssetPath = Join-Path $PSScriptRoot 'public\assets\ember-bloom.png'
$assetRoot = Join-Path $install.ResourceRoot 'github-skins-assets'
$current = [System.IO.File]::ReadAllText($stylePath)
$isInstalled = $current.IndexOf($MarkerBegin, [StringComparison]::Ordinal) -ge 0 -or
    $current.IndexOf($LegacyMarkerBegin, [StringComparison]::Ordinal) -ge 0
$themeMatch = [regex]::Match($current, '/\* GITHUB-DESKTOP-SKIN:THEME ([a-z-]+) \*/')
$installedTheme = if ($themeMatch.Success) { $themeMatch.Groups[1].Value } elseif ($isInstalled) { 'legacy glass' } else { 'none' }

if ($Action -eq 'Status') {
    Write-Output "GitHub Desktop: $($install.Version)"
    Write-Output "Stylesheet:      $stylePath"
    Write-Output "Skin:            $(if ($isInstalled) { 'installed' } else { 'not installed' })"
    Write-Output "Theme:           $installedTheme"
    Write-Output "Backup:          $(if (Test-Path -LiteralPath $backupPath) { $backupPath } else { 'not created' })"
    return
}

$running = @(Get-Process -Name 'GitHubDesktop' -ErrorAction SilentlyContinue)
if ($running.Count -gt 0 -and -not $Force) {
    throw 'GitHub Desktop is running. Close it and try again, or pass -Force and restart the app afterward.'
}

if ($Action -eq 'Uninstall') {
    if (-not $isInstalled) {
        Write-Output "Nothing to remove. No custom skin is installed for GitHub Desktop $($install.Version)."
        return
    }
    if ($PSCmdlet.ShouldProcess($stylePath, "Remove the custom skin from GitHub Desktop $($install.Version)")) {
        $restoredCss = Remove-AllSkinBlocks -Content $current
        [System.IO.File]::WriteAllText($stylePath, "$($restoredCss.TrimEnd())`r`n", $Utf8NoBom)
        Write-Output 'Removed:         GitHub Desktop custom skin'
        Write-Output "Version:         $($install.Version)"
    }
    return
}

if (-not (Test-Path -LiteralPath $themePath -PathType Leaf)) { throw "Theme file not found: '$themePath'." }
if (-not (Test-Path -LiteralPath $corePath -PathType Leaf)) { throw "Theme core not found: '$corePath'." }
if (-not (Test-Path -LiteralPath $sourceAssetPath -PathType Leaf)) { throw "Default theme artwork not found: '$sourceAssetPath'." }

$mediaOverride = ''
$MediaPath = @($MediaPath1, $MediaPath2, $MediaPath3) | Where-Object { $_ }
$customMediaSources = @()
$customMediaNames = @()
if ($MediaPath) {
    foreach ($item in $MediaPath | Select-Object -First 3) {
        $source = (Resolve-Path -LiteralPath $item).Path
        $allowedExtensions = @('.png', '.jpg', '.jpeg', '.webp', '.gif')
        $extension = [System.IO.Path]::GetExtension($source).ToLowerInvariant()
        if ($allowedExtensions -notcontains $extension) {
            throw 'Custom media must be a PNG, JPEG, WebP, or GIF.'
        }
        $hash = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.Substring(0, 10).ToLowerInvariant()
        $customMediaSources += $source
        $customMediaNames += "user-media-$hash$extension"
    }
    $images = 1..3 | ForEach-Object {
        if ($_ -le $customMediaNames.Count) { "url(`"./github-skins-assets/$($customMediaNames[$_ - 1])`")" } else { 'none' }
    }
    $mediaOverride = @"
body.theme-dark {
  --skin-companion-1: $($images[0]);
  --skin-companion-2: $($images[1]);
  --skin-companion-3: $($images[2]);
  --skin-companion-size-1: $($MediaSize1)px;
  --skin-companion-size-2: $($MediaSize2)px;
  --skin-companion-size-3: $($MediaSize3)px;
  --skin-companion-x-1: $($MediaX1)%;
  --skin-companion-y-1: $($MediaY1)%;
  --skin-companion-x-2: $($MediaX2)%;
  --skin-companion-y-2: $($MediaY2)%;
  --skin-companion-x-3: $($MediaX3)%;
  --skin-companion-y-3: $($MediaY3)%;
}
"@
}

$customThemeOverride = ''
if ($Theme -eq 'custom-lab') {
    $glassValues = switch ($CustomGlass) {
        'soft' { @{ Alpha = '0.94'; Blur = '10px' } }
        'strong' { @{ Alpha = '0.62'; Blur = '30px' } }
        default { @{ Alpha = '0.78'; Blur = '20px' } }
    }
    $cornerValues = switch ($CustomCorners) {
        'square' { @{ Large = '0px'; Small = '0px' } }
        'soft' { @{ Large = '8px'; Small = '5px' } }
        'bubble' { @{ Large = '24px'; Small = '16px' } }
        default { @{ Large = '16px'; Small = '10px' } }
    }
    $fontValue = switch ($CustomFont) {
        'rounded' { '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif' }
        'serif' { 'Georgia, "Times New Roman", serif' }
        'mono' { 'Consolas, "Courier New", monospace' }
        default { '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }
    }
    $backgroundValue = switch ($GradientDirection) {
        'down' { "linear-gradient(180deg, $GradientStart, $GradientEnd)" }
        'across' { "linear-gradient(90deg, $GradientStart, $GradientEnd)" }
        'radial' { "radial-gradient(circle at 70% 20%, $GradientEnd, $GradientStart 68%)" }
        default { "linear-gradient(135deg, $GradientStart, $GradientEnd)" }
    }
    $customThemeOverride = @"
body.theme-dark {
  --skin-canvas: $CustomCanvas;
  --skin-background: $backgroundValue;
  --skin-panel: color-mix(in srgb, $CustomSurface $([Math]::Round([double]$glassValues.Alpha * 100))%, transparent);
  --skin-panel-alt: color-mix(in srgb, $CustomSurface 88%, $CustomAccent);
  --skin-panel-strong: color-mix(in srgb, $CustomSurface 92%, $CustomCanvas);
  --skin-toolbar: color-mix(in srgb, $CustomSurface 78%, transparent);
  --skin-input: color-mix(in srgb, $CustomCanvas 82%, $CustomSurface);
  --skin-accent: $CustomAccent;
  --skin-text: $CustomText;
  --skin-muted: color-mix(in srgb, $CustomText 68%, $CustomSurface);
  --skin-accent-hover: color-mix(in srgb, $CustomAccent 82%, white);
  --skin-focus: $CustomAccent;
  --skin-link: $CustomAccent;
  --skin-link-hover: color-mix(in srgb, $CustomAccent 70%, white);
  --skin-blur: $($glassValues.Blur);
  --skin-dialog-blur: $($glassValues.Blur);
  --skin-radius: $($cornerValues.Large);
  --skin-radius-small: $($cornerValues.Small);
  --skin-font: $fontValue;
}
"@
}

if ($PSCmdlet.ShouldProcess($stylePath, "Install '$Theme' for GitHub Desktop $($install.Version)")) {
    if (-not (Test-Path -LiteralPath $backupPath)) {
        [System.IO.File]::Copy($stylePath, $backupPath, $false)
        Write-Output "Backup created:  $backupPath"
    }

    if (-not (Test-Path -LiteralPath $assetRoot -PathType Container)) {
        [System.IO.Directory]::CreateDirectory($assetRoot) | Out-Null
    }
    # Chromium can keep displayed images locked while GitHub Desktop is open.
    # These names are content-stable, so an existing destination is already usable.
    $defaultAssetDestination = Join-Path $assetRoot 'ember-bloom.png'
    if (-not (Test-Path -LiteralPath $defaultAssetDestination -PathType Leaf)) {
        [System.IO.File]::Copy($sourceAssetPath, $defaultAssetDestination, $false)
    }
    for ($index = 0; $index -lt $customMediaSources.Count; $index++) {
        $customMediaDestination = Join-Path $assetRoot $customMediaNames[$index]
        if (-not (Test-Path -LiteralPath $customMediaDestination -PathType Leaf)) {
            [System.IO.File]::Copy($customMediaSources[$index], $customMediaDestination, $false)
        }
    }

    $baseCss = Remove-AllSkinBlocks -Content $current
    $themeCss = [System.IO.File]::ReadAllText($themePath).Trim()
    $coreCss = [System.IO.File]::ReadAllText($corePath).Trim()
    $skinCss = @"
$MarkerBegin
/* GITHUB-DESKTOP-SKIN:THEME $Theme */
$themeCss

$coreCss

$($mediaOverride.Trim())
$($customThemeOverride.Trim())
$MarkerEnd
"@
    $patchedCss = "$($baseCss.TrimEnd())`r`n`r`n$($skinCss.Trim())`r`n"
    [System.IO.File]::WriteAllText($stylePath, $patchedCss, $Utf8NoBom)
    Write-Output 'Installed:       Skin Reactor theme'
    Write-Output "Theme:           $Theme"
    Write-Output "Version:         $($install.Version)"
    Write-Output 'Next:            Restart GitHub Desktop and use the Dark appearance.'
}
