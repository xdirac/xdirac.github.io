@echo off
cd /d "%~dp0"
if not exist "node_modules\markdown-it" (
  call npm ci --ignore-scripts
  if errorlevel 1 goto failed
)
call npm run build
if errorlevel 1 goto failed
start "" "%~dp0dist\index.html"
exit /b 0
:failed
pause
exit /b 1
