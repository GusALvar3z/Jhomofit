@echo off
setlocal EnableExtensions
title JHOMOFIT STUDIO - Iniciar
color 0C
cd /d "%~dp0"

echo ========================================================
echo   JHOMOFIT STUDIO  -  inicio con Docker
echo ========================================================
echo.

where docker >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Docker no esta instalado en este equipo.
    echo Instala Docker Desktop desde: https://www.docker.com/products/docker-desktop/
    echo Despues reinicia la PC y vuelve a ejecutar este archivo.
    echo.
    pause
    exit /b 1
)

docker info >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Docker Desktop no esta corriendo.
    echo Abre "Docker Desktop" y espera a que el estado diga "Engine running".
    echo.
    pause
    exit /b 1
)

if not exist ".env" (
    echo Generando secreto de sesion unico en el archivo .env ...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "$b = New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); 'JHOMOFIT_SESSION_SECRET=' + ([System.BitConverter]::ToString($b) -replace '-','').ToLower() | Set-Content -Encoding ASCII -Path '.env'"
    if errorlevel 1 (
        echo [ERROR] No se pudo crear el archivo .env
        pause
        exit /b 1
    )
)

echo Construyendo e iniciando el contenedor...
echo La primera vez puede tardar varios minutos. No cierres esta ventana.
echo.
docker compose up -d --build
if errorlevel 1 (
    echo.
    echo [ERROR] No se pudo iniciar la aplicacion. Revisa los mensajes de arriba.
    echo Ayuda: docker compose logs --tail 50
    echo.
    pause
    exit /b 1
)

echo.
echo Esperando a que el servidor responda en el puerto 3002...
set /a intentos=0
:esperar
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:3002/login' -TimeoutSec 3 | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 goto siguiente
goto listo

:siguiente
set /a intentos+=1
if %intentos% geq 60 goto sin_respuesta
timeout /t 2 >nul
goto esperar

:sin_respuesta
echo.
echo [AVISO] El contenedor arranco pero el servidor no responde todavia.
echo Revisa los registros con:  docker compose logs --tail 50
echo.
pause
exit /b 1

:listo
echo.
echo Servidor listo. Abriendo http://localhost:3002 ...
start "" "http://localhost:3002"
echo.
echo Para apagar la aplicacion usa DETENER_JHOMOFIT.bat
timeout /t 4 >nul
exit /b 0
