@echo off
setlocal EnableExtensions
title JHOMOFIT STUDIO - Detener
cd /d "%~dp0"

where docker >nul 2>nul
if errorlevel 1 (
    echo Docker no esta instalado en este equipo.
    pause
    exit /b 1
)

echo Deteniendo JHOMOFIT STUDIO...
docker compose down
echo.
echo Listo. Tus datos siguen guardados en el volumen "jhomofit_data".
pause
