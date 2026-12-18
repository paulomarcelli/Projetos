param([string]$Engine = 'C:\Program Files\Epic Games\UE_5.9',[switch]$Capturar,[switch]$Relevo)
$ErrorActionPreference = 'Stop'
$Editor = Join-Path $Engine 'Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
$Projeto = Join-Path $PSScriptRoot 'MesaReinos.uproject'
if (-not (Test-Path -LiteralPath $Editor)) { throw 'O editor Unreal Engine 5.9 não está instalado neste diretório.' }
function Invoke-MesaEditor([string]$Nome,[string]$Sinal) {
    $Script = Join-Path $PSScriptRoot "$Nome.py"
    $Log = Join-Path $PSScriptRoot "Saved\Logs\$Nome.log"
    & $Editor $Projeto "-ExecutePythonScript=$Script" "-abslog=$Log" '-unattended' '-nop4' '-nosplash' '-NoSound' '-RenderOffscreen' '-NoLiveCoding' '-NoSteam' '-NoTextureStreaming' '-NoAnalytics' '-stdout' '-FullStdOutLogOutput'
    if ($LASTEXITCODE -ne 0 -or -not (Select-String -LiteralPath $Log -Pattern $Sinal -Quiet)) {
        throw "Falha na etapa $Nome. Consulte $Log."
    }
}
if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'Content\Mesa\Tabuleiro.umap'))) {
    Invoke-MesaEditor 'Importar' 'MESA_OK'
}
if ($Relevo) {
    Invoke-MesaEditor 'Relevo' 'RELEVO_OK'
}
Invoke-MesaEditor 'Validar' 'VALIDACAO_MESA_OK'
if ($Capturar) {
    Invoke-MesaEditor 'Capturar' 'CAPTURAS_CONCLUIDAS'
}
