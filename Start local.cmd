@echo off
cd /d "%~dp0"
if not exist dist\index.html (
 if not exist node_modules\vite\package.json (
  call npm.cmd ci
  if errorlevel 1 goto failed
 )
 call npm.cmd run build
 if errorlevel 1 goto failed
)
node local.mjs --open
if errorlevel 1 goto failed
exit /b
:failed
echo Check Node.js installation and port 5173.
pause
