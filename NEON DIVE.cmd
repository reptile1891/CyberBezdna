@echo off
setlocal
set "GAME=%~dp0index.html"
set "BROWSER="
for %%B in ("%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe") do if not defined BROWSER if exist "%%~B" set "BROWSER=%%~B"
if not defined BROWSER (
  start "" "%GAME%"
  exit /b
)
start "" "%BROWSER%" --user-data-dir="%LOCALAPPDATA%\NeonDive\Player" --no-first-run --no-default-browser-check --start-fullscreen --autoplay-policy=no-user-gesture-required "%GAME%"
