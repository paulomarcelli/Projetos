param([switch]$Ensaio,[string]$Engine='C:\Program Files\Epic Games\UE_5.9')
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
$editor=Join-Path $Engine 'Engine\Binaries\Win64\UnrealEditor.exe'
if(!(Test-Path "$root\node_modules\tsx")){throw 'Execute npm ci na pasta War-Narnia antes de jogar.'}
if(!(Test-Path "$PSScriptRoot\Binaries\Win64\UnrealEditor-MesaReinos.dll")){& "$PSScriptRoot\Compilar.ps1" -Engine $Engine}
$null=New-Item -ItemType Directory -Force -Path "$PSScriptRoot\Saved\Frames"
$session=Join-Path $PSScriptRoot ("Saved\campanha-"+[guid]::NewGuid()+".tmp")
$nodeArgs="--import tsx Unreal/Campanha.ts ""$session"""
if($Ensaio){$nodeArgs+=" --ensaio"}
$motor=Start-Process -FilePath (Get-Command node.exe).Source -ArgumentList $nodeArgs -WorkingDirectory $root -PassThru -WindowStyle Hidden
try{
    for($i=0;$i -lt 120 -and !(Test-Path -LiteralPath $session);$i++){
        if($motor.HasExited){throw 'O motor da campanha encerrou durante a inicialização.'}
        Start-Sleep -Milliseconds 100
    }
    if(!(Test-Path -LiteralPath $session)){throw 'Tempo esgotado iniciando a campanha.'}
    $opts="""$PSScriptRoot\MesaReinos.uproject"" -game -windowed -ResX=1600 -ResY=900 -NoSplash -NoLiveCoding -NoAnalytics -NoSteam -MesaSessao=""$session"" -abslog=""$PSScriptRoot\Saved\Logs\Partida.log"""
    if($Ensaio){$opts+=' -Ensaio -unattended -NoSound -RenderOffscreen -NoTextureStreaming'}
    $jogo=Start-Process -FilePath $editor -ArgumentList $opts -PassThru -WindowStyle $(if($Ensaio){'Hidden'}else{'Normal'})
    $jogo.WaitForExit()
    if($jogo.ExitCode){throw "A Unreal encerrou com código $($jogo.ExitCode)."}
    if($Ensaio -and !(Select-String -Path "$PSScriptRoot\Saved\Logs\Partida.log" -Pattern 'FIM_ENSAIO .*terra=1 mar=1' -Quiet)){throw 'Ensaio incompleto. Verifique Saved/Logs/Partida.log.'}
}finally{
    if(!$motor.HasExited){$motor.Kill()}
    if(Test-Path -LiteralPath $session){Remove-Item -LiteralPath $session}
}
