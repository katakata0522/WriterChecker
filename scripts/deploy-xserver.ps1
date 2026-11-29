param(
    [string]$ProjectDir = "",
    [string]$SshKeyPath = "C:\Users\tomok\.ssh\katakatalab_actions_ed25519",
    [string]$SshHost = "hajikkoroom.xsrv.jp",
    [int]$SshPort = 10022,
    [string]$SshUser = "hajikkoroom",
    [string]$RemoteDir = "/home/hajikkoroom/katakatalab.com/public_html/writer-checker",
    [string]$BaseUrl = "https://katakatalab.com/writer-checker/"
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($ProjectDir)) {
    $ProjectDir = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
}

if (!(Test-Path -LiteralPath $ProjectDir)) {
    throw "ProjectDir not found: $ProjectDir"
}
if (!(Test-Path -LiteralPath $SshKeyPath)) {
    throw "SshKeyPath not found: $SshKeyPath"
}

$files = @(
    ".htaccess",
    "index.html",
    "style.css",
    "style.min.css",
    "style-v3.css",
    "manifest.json",
    "sw.js",
    "robots.txt",
    "sitemap.xml"
)

$dirs = @(
    "guide",
    "privacy",
    "terms",
    "icons",
    "js",
    "vendor"
)

Push-Location $ProjectDir
try {
    Write-Host "Running QA gate..."
    & npm run qa:gate
    if ($LASTEXITCODE -ne 0) {
        throw "QA gate failed."
    }

    $remoteTarget = "${SshUser}@${SshHost}:$RemoteDir/"
    $quotedRemoteDir = "'" + $RemoteDir.Replace("'", "'\''") + "'"
    Write-Host "Syncing files to Xserver..."
    & ssh -i $SshKeyPath -p $SshPort "$SshUser@$SshHost" "mkdir -p -- $quotedRemoteDir"
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to prepare deployment directory on remote host."
    }

    foreach ($file in $files) {
        & scp -i $SshKeyPath -P $SshPort $file $remoteTarget
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to upload file: $file"
        }
    }

    foreach ($dir in $dirs) {
        & scp -i $SshKeyPath -P $SshPort -r $dir $remoteTarget
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to upload directory: $dir"
        }
    }

    & ssh -i $SshKeyPath -p $SshPort "$SshUser@$SshHost" "find $quotedRemoteDir -type d -exec chmod 755 {} \; && find $quotedRemoteDir -type f -exec chmod 644 {} \; && chmod 755 $quotedRemoteDir/js"
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to normalize permissions on remote host."
    }

    Write-Host "Running production verify..."
    node "$ProjectDir/scripts/verify-production.mjs" $BaseUrl
    if ($LASTEXITCODE -ne 0) {
        throw "Production verification failed."
    }

    Write-Host "Deploy completed."
}
finally {
    Pop-Location
}
