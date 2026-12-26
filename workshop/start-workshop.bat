@echo off
setlocal EnableExtensions
title Open World workshop
cd /d "%~dp0"

rem The workshop: Blender without a window, waiting for 3D models in the folder in.
rem It starts again by itself after every model, and whenever workshop.py is replaced by a newer one.
rem Close this window to stop it.

set "BLENDER="
for /d %%D in ("..\BlenderSoftware\*") do if exist "%%~fD\blender.exe" set "BLENDER=%%~fD\blender.exe"
if not defined BLENDER for /d %%D in ("%ProgramFiles%\Blender Foundation\*") do if exist "%%~fD\blender.exe" set "BLENDER=%%~fD\blender.exe"
if not defined BLENDER for /f "delims=" %%P in ('where blender.exe 2^>nul') do if not defined BLENDER set "BLENDER=%%P"
if not defined BLENDER goto noblender
if not exist "%~dp0workshop.py" goto noscript

echo Blender: %BLENDER%

:again
"%BLENDER%" --background --factory-startup --disable-autoexec -noaudio --python "%~dp0workshop.py"
timeout /t 3 /nobreak >nul
goto again

:noblender
echo.
echo Blender was not found.
echo It is looked for in the folder BlenderSoftware beside this folder,
echo in Program Files\Blender Foundation, and on the PATH.
echo.
pause
exit /b 1

:noscript
echo.
echo The file workshop.py is missing beside this file.
echo.
pause
exit /b 1
