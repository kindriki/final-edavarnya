$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$certDirectory = Join-Path $projectRoot 'deploy\certs'
$certificate = Join-Path $certDirectory 'edavarnya.localhost.pem'
$privateKey = Join-Path $certDirectory 'edavarnya.localhost-key.pem'

if (-not (Get-Command mkcert -ErrorAction SilentlyContinue)) {
    throw 'mkcert не найден. Установите его командой: winget install -e --id FiloSottile.mkcert, затем перезапустите PowerShell.'
}

New-Item -ItemType Directory -Force -Path $certDirectory | Out-Null

if ((Test-Path $certificate) -and (Test-Path $privateKey)) {
    Write-Host 'Локальный сертификат уже существует:' -ForegroundColor Green
    Write-Host $certificate
    Write-Host $privateKey
    exit 0
}

if ((Test-Path $certificate) -or (Test-Path $privateKey)) {
    throw 'Найдена только часть пары сертификат/ключ. Удалите неполную пару из deploy\certs и запустите скрипт повторно.'
}

& mkcert -cert-file $certificate -key-file $privateKey 'edavarnya.localhost' 'localhost' '127.0.0.1' '::1'
if ($LASTEXITCODE -ne 0) {
    throw 'mkcert не смог создать сертификат. Проверьте установку корневого сертификата командой mkcert -install.'
}

if (-not (Test-Path $certificate) -or -not (Test-Path $privateKey)) {
    throw 'mkcert завершился без ошибки, но файлы сертификата не найдены.'
}

Write-Host 'Сертификат и ключ созданы локально. Не добавляйте их в Git.' -ForegroundColor Green
