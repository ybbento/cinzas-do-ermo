@echo off
setlocal
cd /d "%~dp0"
set "ROOT=%CD%"
set "VERSION=6000.3.30f1"
if not defined UNITY_EDITOR set "UNITY_EDITOR=%ProgramFiles%\Unity\Hub\Editor\%VERSION%\Editor\Unity.exe"
if not exist "%UNITY_EDITOR%" (
  echo ERRO: Unity %VERSION% nao encontrada. Instale pelo Unity Hub ou defina UNITY_EDITOR com o caminho do Unity.exe.
  pause
  exit /b 1
)
if not exist "%ROOT%\Assets\Resources\ErmoContent\slice.json" (
  echo ERRO: recursos ausentes. Extraia o pacote completo.
  pause
  exit /b 1
)
echo Feche qualquer Editor Unity aberto neste projeto antes de continuar.
echo A compilacao usa a tua instalacao e licenca ativada. Nenhum login sera solicitado pelo script.
set "BUILD=%ROOT%\output\Windows\build_%RANDOM%_%RANDOM%"
set "LOG=%BUILD%\logs"
mkdir "%LOG%" || goto failed
set "EXE=%BUILD%\CinzasDoErmo.exe"
echo Compilando Windows x64...
start "" /wait "%UNITY_EDITOR%" -batchmode -nographics -quit -projectPath "%ROOT%" -buildTarget StandaloneWindows64 -executeMethod Ermo.Production.ProductionBuilder.Build -ermoOutput "%EXE%" -logFile "%LOG%\unity-build.log"
if errorlevel 1 goto failed
findstr /c:"ERMO_BUILD_PASS:" "%LOG%\unity-build.log" >nul || goto failed
if not exist "%EXE%" goto failed
if not exist "%BUILD%\CinzasDoErmo_Data" goto failed
echo Build real do Unity gerada. Rodando smoke test inicial...
start "" /wait "%EXE%" -ermoSmoke -screen-width 1280 -screen-height 720 -screen-fullscreen 0 -logFile "%LOG%\unity-smoke.log"
if errorlevel 1 goto smoke_failed
findstr /c:"ERMO_SMOKE_PASS:" "%LOG%\unity-smoke.log" >nul || goto smoke_failed
echo.
copy /y "%ROOT%\Revisar_Edrik.cmd" "%BUILD%\Revisar_Edrik.cmd" >nul || goto failed
echo SUCESSO: %EXE%
echo Mantenha o exe, a pasta _Data, UnityPlayer.dll e demais arquivos juntos.
start "" explorer "%BUILD%"
pause
exit /b 0
:failed
echo FALHA de compilacao. Consulte "%LOG%\unity-build.log". Nao use um EXE de tentativa anterior.
pause
exit /b 1
:smoke_failed
echo Build criada, mas o smoke test falhou. Consulte "%LOG%\unity-smoke.log".
pause
exit /b 2
