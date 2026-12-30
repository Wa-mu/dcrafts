@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules\next\dist\bin\next" (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
call npm.cmd run demo -- --production
if errorlevel 1 goto failed
echo Open http://127.0.0.1:3000/shop
pause
exit /b 0

:failed
echo Check that Node.js 24 and Docker Desktop are installed.
pause
exit /b 1
