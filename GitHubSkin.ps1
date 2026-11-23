[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [ValidateSet('Install', 'Uninstall', 'Status')]
    [string]$Action = 'Install',

    [switch]$Force
)

$ErrorActionPreference = 'Stop'
$MarkerBegin = '/* GITHUB-DESKTOP-GLASS:BEGIN */'
$MarkerEnd = '/* GITHUB-DESKTOP-GLASS:END */'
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

function Remove-SkinBlock {
    param([Parameter(Mandatory)][string]$Content)

    $start = $Content.IndexOf($MarkerBegin, [StringComparison]::Ordinal)
    if ($start -lt 0) {
        return $Content
    }

    $end = $Content.IndexOf($MarkerEnd, $start, [StringComparison]::Ordinal)
    if ($end -lt 0) {
        throw 'The skin start marker exists, but its end marker is missing. Refusing to rewrite the stylesheet.'
    }

    $end += $MarkerEnd.Length
    $before = $Content.Substring(0, $start).TrimEnd("`r", "`n")
    $after = $Content.Substring($end).TrimStart("`r", "`n")

    if ($after.Length -eq 0) {
        return $before
    }

    return "$before`r`n$after"
}

$install = Get-GitHubDesktopInstall
$stylePath = $install.StylePath
$backupPath = "$stylePath.github-skins-backup"
$skinPath = Join-Path $PSScriptRoot 'glassmorphism.css'
$current = [System.IO.File]::ReadAllText($stylePath)
$isInstalled = $current.IndexOf($MarkerBegin, [StringComparison]::Ordinal) -ge 0

if ($Action -eq 'Status') {
    Write-Output "GitHub Desktop: $($install.Version)"
    Write-Output "Stylesheet:      $stylePath"
    Write-Output "Glass skin:      $(if ($isInstalled) { 'installed' } else { 'not installed' })"
    Write-Output "Backup:          $(if (Test-Path -LiteralPath $backupPath) { $backupPath } else { 'not created' })"
    return
}

$running = @(Get-Process -Name 'GitHubDesktop' -ErrorAction SilentlyContinue)
if ($running.Count -gt 0 -and -not $Force) {
    throw 'GitHub Desktop is running. Close it and try again, or pass -Force and restart the app afterward.'
}

if ($Action -eq 'Install') {
    if (-not (Test-Path -LiteralPath $skinPath -PathType Leaf)) {
        throw "Skin file not found: '$skinPath'."
    }

    if ($PSCmdlet.ShouldProcess($stylePath, "Install glassmorphism skin for GitHub Desktop $($install.Version)")) {
        if (-not (Test-Path -LiteralPath $backupPath)) {
            [System.IO.File]::Copy($stylePath, $backupPath, $false)
            Write-Output "Backup created:  $backupPath"
        }

        $baseCss = Remove-SkinBlock -Content $current
        $skinCss = [System.IO.File]::ReadAllText($skinPath).Trim()
        $patchedCss = "$($baseCss.TrimEnd())`r`n`r`n$skinCss`r`n"
        [System.IO.File]::WriteAllText($stylePath, $patchedCss, $Utf8NoBom)
        Write-Output "Installed:       GitHub Desktop Glass"
        Write-Output "Version:         $($install.Version)"
        Write-Output 'Next:            Open GitHub Desktop and use the Dark appearance.'
    }
    return
}

if (-not $isInstalled) {
    Write-Output "Nothing to remove. The glass skin is not installed for GitHub Desktop $($install.Version)."
    return
}

if ($PSCmdlet.ShouldProcess($stylePath, "Remove glassmorphism skin from GitHub Desktop $($install.Version)")) {
    $restoredCss = Remove-SkinBlock -Content $current
    [System.IO.File]::WriteAllText($stylePath, "$($restoredCss.TrimEnd())`r`n", $Utf8NoBom)
    Write-Output "Removed:         GitHub Desktop Glass"
    Write-Output "Version:         $($install.Version)"
}
