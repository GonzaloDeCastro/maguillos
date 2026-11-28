# Graba cada linea con la voz "Microsoft Pablo" de Windows (lo usa generar-voces.py). -Trabajos: JSON [{ssml, wav}]
param([Parameter(Mandatory = $true)][string]$Trabajos)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq "AsTask" -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$voz = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like "*Pablo*" } | Select-Object -First 1
if (-not $voz) { throw "No esta instalada la voz Microsoft Pablo (Configuracion > Hora e idioma > Voz)" }
$synth.Voice = $voz
$lista = Get-Content -Raw -Encoding UTF8 $Trabajos | ConvertFrom-Json
foreach ($j in $lista) {
  $op = $synth.SynthesizeSsmlToStreamAsync($j.ssml)
  $task = $asTask.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream]).Invoke($null, @($op))
  $stream = $task.Result
  $net = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
  $file = [System.IO.File]::Create($j.wav)
  $net.CopyTo($file)
  $file.Close(); $net.Close()
}
Write-Output "grabadas $($lista.Count)"
