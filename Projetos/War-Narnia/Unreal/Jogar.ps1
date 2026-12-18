param([switch]$Ensaio,[switch]$Gravar,[string]$Engine='C:\Program Files\Epic Games\UE_5.9')
$ErrorActionPreference='Stop'
if($Gravar){$Ensaio=$true}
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
    if($Gravar){
        $clip=[guid]::NewGuid().ToString()
        $frames=Join-Path $PSScriptRoot "Saved\Frames\$clip"
        $null=New-Item -ItemType Directory -Path $frames
        $opts+=" -MesaFilme=$clip -usefixedtimestep -fps=30"
    }
    $jogo=Start-Process -FilePath $editor -ArgumentList $opts -PassThru -WindowStyle $(if($Ensaio){'Hidden'}else{'Normal'})
    $jogo.WaitForExit()
    if($jogo.ExitCode){throw "A Unreal encerrou com código $($jogo.ExitCode)."}
    if($Ensaio -and !(Select-String -Path "$PSScriptRoot\Saved\Logs\Partida.log" -Pattern 'FIM_ENSAIO .*terra=1 mar=1' -Quiet)){throw 'Ensaio incompleto. Verifique Saved/Logs/Partida.log.'}
    if($Ensaio -and !(Select-String -Path "$PSScriptRoot\Saved\Logs\Partida.log" -Pattern 'COMANDO_HUD' -Quiet)){throw 'Falha na verificação da interface.'}
    if($Gravar){
        & ffmpeg -hide_banner -loglevel error -framerate 30 -i "$frames\%04d.png" -c:v libx264 -pix_fmt yuv420p -preset fast -crf 17 -movflags +faststart "$frames.mp4"
        if($LASTEXITCODE){throw 'Falha ao codificar o vídeo.'}
        Write-Output "$frames.mp4"
    }
}finally{
    if(!$motor.HasExited){$motor.Kill()}
    if(Test-Path -LiteralPath $session){Remove-Item -LiteralPath $session}
}
