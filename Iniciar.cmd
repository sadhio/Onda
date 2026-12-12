@echo off
cd /d "%~dp0"
if exist "dist\Onda\Onda.exe" (
  start "" "dist\Onda\Onda.exe"
) else (
  npm.cmd start
)
