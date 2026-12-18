param([string]$Engine = 'C:\Program Files\Epic Games\UE_5.9')
$ErrorActionPreference = 'Stop'
& (Join-Path $Engine 'Engine\Build\BatchFiles\Build.bat') MesaReinosEditor Win64 Development "-Project=$PSScriptRoot\MesaReinos.uproject" -WaitMutex -NoHotReloadFromIDE -MaxParallelActions=4
if ($LASTEXITCODE) { throw 'Falha ao compilar o módulo de jogo.' }
