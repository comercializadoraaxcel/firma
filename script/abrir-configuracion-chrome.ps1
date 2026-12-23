$config = (Get-Content -Raw -Encoding UTF8 (Join-Path $PSScriptRoot '../package.json') | ConvertFrom-Json).config
$chromePath = Join-Path $env:ProgramFiles $config.chrome.ejecutable
if (-not (Test-Path -LiteralPath $chromePath)) {
    $chromePath = Join-Path ${env:ProgramFiles(x86)} $config.chrome.ejecutable
}
if (-not (Test-Path -LiteralPath $chromePath)) {
    $chromePath = Join-Path $env:LOCALAPPDATA $config.chrome.ejecutable
}
if (-not (Test-Path -LiteralPath $chromePath)) {
    throw 'No se encontro Google Chrome instalado.'
}

# Abrir la configuracion en Chrome sin crear un perfil adicional.
Start-Process -FilePath $chromePath -ArgumentList $config.chrome.inspeccion
Write-Host 'En tu Chrome habitual, habilita la depuracion remota y ejecuta: npm run email'
Write-Host 'Acepta la conexion cuando Chrome lo solicite.'
