@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Folio needs Node.js 22 or later. Install Node.js, then run Start-Folio.bat again.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -Command "$p=47832; $running=Test-NetConnection 127.0.0.1 -Port $p -InformationLevel Quiet -WarningAction SilentlyContinue; if(-not $running){$env:FOLIO_PORT='47832'; Start-Process -FilePath (Get-Command node).Source -ArgumentList 'server.cjs' -WorkingDirectory '%CD%' -WindowStyle Hidden; Start-Sleep -Seconds 2}; Start-Process 'http://127.0.0.1:47832'"
endlocal
