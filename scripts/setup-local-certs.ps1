$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$certDirectory = Join-Path $projectRoot 'deploy\certs'

$certificate = Join-Path $certDirectory 'edavarnya.localhost.pem'
$privateKey = Join-Path $certDirectory 'edavarnya.localhost-key.pem'

if (-not (Get-Command mkcert -ErrorAction SilentlyContinue)) {
    throw 'mkcert was not found. Check PATH.'
}

New-Item -ItemType Directory -Force -Path $certDirectory | Out-Null

if ((Test-Path $certificate) -and (Test-Path $privateKey)) {
    Write-Host 'Certificate already exists.' -ForegroundColor Green
    return
}

if ((Test-Path $certificate) -or (Test-Path $privateKey)) {
    throw 'Incomplete certificate pair. Remove existing files and retry.'
}

& mkcert -cert-file $certificate -key-file $privateKey edavarnya.localhost localhost 127.0.0.1 ::1

if ($LASTEXITCODE -ne 0) {
    throw 'mkcert failed to create the certificate.'
}

if (-not (Test-Path $certificate) -or -not (Test-Path $privateKey)) {
    throw 'Certificate files were not created.'
}

Write-Host 'Certificate and private key created successfully.' -ForegroundColor Green
