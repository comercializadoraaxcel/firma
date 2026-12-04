$chromePath = Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'
if (-not (Test-Path -LiteralPath $chromePath)) {
    $chromePath = Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'
}
if (-not (Test-Path -LiteralPath $chromePath)) {
    $chromePath = Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe'
}
if (-not (Test-Path -LiteralPath $chromePath)) {
    throw 'No se encontro Google Chrome instalado.'
}

# Abrir la configuracion en Chrome sin crear un perfil adicional.
Start-Process -FilePath $chromePath -ArgumentList 'chrome://inspect/#remote-debugging'
Write-Host 'En tu Chrome habitual, habilita la depuracion remota y ejecuta: npm run email'
Write-Host 'Acepta la conexion cuando Chrome lo solicite.'
