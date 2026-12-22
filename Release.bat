@echo off
setlocal
title QPlug Designer - release
cd /d "%~dp0"

echo.
echo  ============================================================
echo   QPlug Designer  -  release
echo   Bumps package.json, tags v^<version^> and pushes both.
echo   GitHub Actions then builds the installers and creates
echo   the release automatically (a version with a hyphen,
echo   e.g. 1.0.3-beta.1, becomes a pre-release).
echo  ============================================================
echo.

set "VER=%~1"
if defined VER goto check
set /p "VER=Version to release (e.g. 1.0.3 or 1.0.3-beta.1): "
if not defined VER goto noversion

:check
rem strip an optional leading "v"
if "%VER:~0,1%"=="v" set "VER=%VER:~1%"

rem working tree must be clean
set "TMPF=%TEMP%\qplug-git-status.txt"
git status --porcelain > "%TMPF%"
set "SIZE=0"
for %%a in ("%TMPF%") do set "SIZE=%%~za"
if not "%SIZE%"=="0" goto dirty

echo  Version : %VER%
echo  Bumping package.json and creating tag v%VER% ...
echo.
call npm version %VER% -m "Release v%%%%s"
if errorlevel 1 goto npmfailed

echo.
echo  Pushing commit and tag v%VER% ...
git push origin main
if errorlevel 1 goto pushfailed
git push origin "v%VER%"
if errorlevel 1 goto pushfailed

echo.
echo  ============================================================
echo   Release v%VER% started. GitHub Actions is now building
echo   the installers and will publish the release (~5-10 min):
echo.
echo   Actions :  https://github.com/SacTen777/qplug-designer/actions
echo   Releases:  https://github.com/SacTen777/qplug-designer/releases
echo  ============================================================
pause
exit /b 0

:noversion
echo  ERROR: no version given.  Usage: %~nx0 1.0.3
pause
exit /b 1

:dirty
echo  ERROR: working tree is not clean - commit first with Push.bat.
pause
exit /b 1

:npmfailed
echo.
echo  VERSION BUMP FAILED (e.g. tag already exists) - nothing was pushed.
pause
exit /b 1

:pushfailed
echo.
echo  PUSH FAILED - check the messages above.
pause
exit /b 1
