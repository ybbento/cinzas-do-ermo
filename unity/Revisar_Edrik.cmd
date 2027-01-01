@echo off
setlocal
cd /d "%~dp0"
if not exist "CinzasDoErmo.exe" (
  echo Execute a copia de Revisar_Edrik.cmd na pasta do jogo gerado pelo script de build.
  pause
  exit /b 1
)
if not exist "logs" mkdir "logs" || exit /b 1
set "LOG=%CD%\logs\revisao_%RANDOM%_%RANDOM%.log"
echo Testando cinco biomas e duas hordas com FX completo e reduzido. Mantenha a janela visivel.
start "" /wait "%CD%\CinzasDoErmo.exe" -ermoRevisao -screen-width 1280 -screen-height 720 -screen-fullscreen 0 -logFile "%LOG%"
if errorlevel 1 goto failed
findstr /c:"ERMO_REVIEW_PASS:" "%LOG%" >nul || goto failed
echo Concluido. Consulte os 20 PNGs e medidas.csv na subpasta criada em Revisoes.
start "" explorer "%CD%\Revisoes"
exit /b 0
:failed
echo Falha na revisao de Edrik. Consulte "%LOG%".
pause
exit /b 1
