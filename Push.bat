@echo off
setlocal
title QPlug Designer - push to GitHub
cd /d "%~dp0"

echo.
echo  ============================================================
echo   QPlug Designer  -  upload to GitHub
echo   Commit all changes and push to origin/main
echo  ============================================================
echo.

set "TMPF=%TEMP%\qplug-git-status.txt"
git status --porcelain > "%TMPF%"
set "SIZE=0"
for %%a in ("%TMPF%") do set "SIZE=%%~za"
if "%SIZE%"=="0" goto push

echo  Changes found:
git status --short
echo.

rem commit message: first argument, otherwise ask
set "MSG=%~1"
if defined MSG goto commit
set /p "MSG=Commit message (empty = cancel): "
if not defined MSG goto nomessage

:commit
git add -A
git commit -m "%MSG%"
if errorlevel 1 goto commitfailed

:push
git push origin main
if errorlevel 1 goto pushfailed

echo.
echo  Done.  https://github.com/SacTen777/qplug-designer
pause
exit /b 0

:nomessage
echo  ERROR: no commit message given.
pause
exit /b 1

:commitfailed
echo.
echo  COMMIT FAILED.
pause
exit /b 1

:pushfailed
echo.
echo  PUSH FAILED - the remote may have new commits.
echo  Run:  git pull --rebase   then start this script again.
pause
exit /b 1
