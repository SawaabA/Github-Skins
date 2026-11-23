[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [ValidateSet('Install', 'Uninstall', 'Status')]
    [string]$Action = 'Install',

    [ValidateSet('ember-bloom', 'violet-static', 'acid-moss', 'paper-signal')]
    [string]$Theme = 'ember-bloom',

    [ValidateRange(0, 100)]
    [int]$MediaOpacity = 48,

    [ValidateRange(0, 24)]
    [int]$MediaBlur = 0,

    [ValidateSet('left', 'center', 'right')]
    [string]$MediaPosition = 'center',

    [ValidateSet('cover', 'contain')]
    [string]$MediaFit = 'cover',

    [string]$MediaPath,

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
$customMediaSource = $null
$customMediaName = $null
if ($MediaPath) {
    $customMediaSource = (Resolve-Path -LiteralPath $MediaPath).Path
    $allowedExtensions = @('.png', '.jpg', '.jpeg', '.webp', '.gif')
    $extension = [System.IO.Path]::GetExtension($customMediaSource).ToLowerInvariant()
    if ($allowedExtensions -notcontains $extension) {
        throw 'Custom media must be a PNG, JPEG, WebP, or GIF.'
    }
    $hash = (Get-FileHash -LiteralPath $customMediaSource -Algorithm SHA256).Hash.Substring(0, 10).ToLowerInvariant()
    $customMediaName = "user-media-$hash$extension"
    $opacityValue = [Math]::Round($MediaOpacity / 100, 2).ToString([Globalization.CultureInfo]::InvariantCulture)
    $mediaOverride = @"
body.theme-dark {
  --skin-media: url("./github-skins-assets/$customMediaName");
  --skin-media-opacity: $opacityValue;
  --skin-media-blur: $($MediaBlur)px;
  --skin-media-position: $MediaPosition;
  --skin-media-fit: $MediaFit;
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
    [System.IO.File]::Copy($sourceAssetPath, (Join-Path $assetRoot 'ember-bloom.png'), $true)
    if ($customMediaSource) {
        [System.IO.File]::Copy($customMediaSource, (Join-Path $assetRoot $customMediaName), $true)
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
$MarkerEnd
"@
    $patchedCss = "$($baseCss.TrimEnd())`r`n`r`n$($skinCss.Trim())`r`n"
    [System.IO.File]::WriteAllText($stylePath, $patchedCss, $Utf8NoBom)
    Write-Output 'Installed:       Skin Reactor theme'
    Write-Output "Theme:           $Theme"
    Write-Output "Version:         $($install.Version)"
    Write-Output 'Next:            Restart GitHub Desktop and use the Dark appearance.'
}
