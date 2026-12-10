@echo off
setlocal EnableExtensions EnableDelayedExpansion

REM =============================================================================
REM  START_MATRIZ_RIESGOS_VPN_SHARE.bat
REM  Levanta Backend FastAPI + Frontend Vite para compartir por VPN/red interna
REM  Ubicacion esperada: raiz del proyecto C:\dev\matriz-riesgos-plantas
REM =============================================================================

title Matriz Riesgos Plantas - Launcher VPN

echo.
echo ================================================================================
echo   MATRIZ DE RIESGOS PLANTAS - SERVIDOR LOCAL/VPN
echo ================================================================================
echo.

set "PROJECT_DIR=%~dp0"
if "%PROJECT_DIR:~-1%"=="\" set "PROJECT_DIR=%PROJECT_DIR:~0,-1%"

set "BACKEND_DIR=%PROJECT_DIR%\backend"
set "FRONTEND_DIR=%PROJECT_DIR%\frontend"

set "BACKEND_PORT=8011"
set "FRONTEND_PORT=5180"

echo Proyecto : %PROJECT_DIR%
echo Backend  : %BACKEND_DIR%
echo Frontend : %FRONTEND_DIR%
echo.

if not exist "%BACKEND_DIR%" (
    echo [ERROR] No existe la carpeta backend:
    echo %BACKEND_DIR%
    goto END_ERROR
)

if not exist "%FRONTEND_DIR%" (
    echo [ERROR] No existe la carpeta frontend:
    echo %FRONTEND_DIR%
    goto END_ERROR
)

REM Detectar IP IPv4 preferente para compartir por VPN/red
set "LOCAL_IP="

for /f "tokens=2 delims=:" %%A in ('ipconfig ^| findstr /i "IPv4"') do (
    set "CANDIDATE=%%A"
    set "CANDIDATE=!CANDIDATE: =!"

    echo !CANDIDATE! | findstr /r "^127\." >nul
    if errorlevel 1 (
        echo !CANDIDATE! | findstr /r "^169\.254\." >nul
        if errorlevel 1 (
            if not defined LOCAL_IP set "LOCAL_IP=!CANDIDATE!"
        )
    )
)

if not defined LOCAL_IP (
    set "LOCAL_IP=localhost"
)

echo IP detectada para compartir: %LOCAL_IP%
echo.

where python >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Python no esta disponible en PATH.
    echo Instala Python o activa el entorno correcto antes de ejecutar.
    goto END_ERROR
)

where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] npm no esta disponible en PATH.
    echo Instala Node.js o valida que npm este disponible.
    goto END_ERROR
)

REM Variables Backend
set "APP_MODE=prod"
set "GCP_PROJECT_ID=psa-intreg-aad"
set "BQ_PROJECT_ID=psa-intreg-aad"
set "BQ_DATASET_GOLD=riesgos_plantas_gold"
set "BQ_DATASET_SILVER=riesgos_plantas_silver"
set "BQ_DATASET_BRONZE=riesgos_plantas_bronze"
set "BQ_VIEW_MAPA_ACTUAL=vw_mapa_burbujas_plantas_actual"
set "PYTHONPATH=%BACKEND_DIR%"

REM Variables Frontend
set "VITE_APP_MODE=prod"
set "VITE_USE_MOCKS=false"
set "VITE_API_BASE_URL=http://%LOCAL_IP%:%BACKEND_PORT%"
set "VITE_API_URL=http://%LOCAL_IP%:%BACKEND_PORT%"

echo Variables clave:
echo   APP_MODE=%APP_MODE%
echo   BQ_PROJECT_ID=%BQ_PROJECT_ID%
echo   VITE_API_BASE_URL=%VITE_API_BASE_URL%
echo.

if exist "%BACKEND_DIR%\.venv\Scripts\activate.bat" (
    set "USE_VENV=1"
) else (
    set "USE_VENV=0"
    echo [ADVERTENCIA] No se encontro .venv en backend. Se intentara usar Python global.
)

if not exist "%FRONTEND_DIR%\node_modules" (
    echo [ADVERTENCIA] No existe node_modules en frontend.
    echo Instalando dependencias con npm install...
    pushd "%FRONTEND_DIR%"
    call npm install
    if errorlevel 1 (
        popd
        echo [ERROR] npm install fallo.
        goto END_ERROR
    )
    popd
)

echo Revisando puertos %BACKEND_PORT% y %FRONTEND_PORT%...
for /f "tokens=5" %%P in ('netstat -ano ^| findstr ":%BACKEND_PORT% " ^| findstr "LISTENING"') do (
    echo [INFO] Puerto backend %BACKEND_PORT% ocupado por PID %%P
    echo        Si falla el arranque, cierra ese proceso o cambia el puerto.
)
for /f "tokens=5" %%P in ('netstat -ano ^| findstr ":%FRONTEND_PORT% " ^| findstr "LISTENING"') do (
    echo [INFO] Puerto frontend %FRONTEND_PORT% ocupado por PID %%P
    echo        Si falla el arranque, cierra ese proceso o cambia el puerto.
)

echo.
echo Iniciando servidores...
echo.

REM Backend
if "%USE_VENV%"=="1" (
    start "BACKEND - Matriz Riesgos Plantas API" cmd /k "cd /d "%BACKEND_DIR%" && call ".venv\Scripts\activate.bat" && set APP_MODE=%APP_MODE% && set GCP_PROJECT_ID=%GCP_PROJECT_ID% && set BQ_PROJECT_ID=%BQ_PROJECT_ID% && set BQ_DATASET_GOLD=%BQ_DATASET_GOLD% && set BQ_DATASET_SILVER=%BQ_DATASET_SILVER% && set BQ_DATASET_BRONZE=%BQ_DATASET_BRONZE% && set BQ_VIEW_MAPA_ACTUAL=%BQ_VIEW_MAPA_ACTUAL% && set PYTHONPATH=%BACKEND_DIR% && echo Backend escuchando en http://0.0.0.0:%BACKEND_PORT% && python -m uvicorn app.main:app --reload --host 0.0.0.0 --port %BACKEND_PORT%"
) else (
    start "BACKEND - Matriz Riesgos Plantas API" cmd /k "cd /d "%BACKEND_DIR%" && set APP_MODE=%APP_MODE% && set GCP_PROJECT_ID=%GCP_PROJECT_ID% && set BQ_PROJECT_ID=%BQ_PROJECT_ID% && set BQ_DATASET_GOLD=%BQ_DATASET_GOLD% && set BQ_DATASET_SILVER=%BQ_DATASET_SILVER% && set BQ_DATASET_BRONZE=%BQ_DATASET_BRONZE% && set BQ_VIEW_MAPA_ACTUAL=%BQ_VIEW_MAPA_ACTUAL% && set PYTHONPATH=%BACKEND_DIR% && echo Backend escuchando en http://0.0.0.0:%BACKEND_PORT% && python -m uvicorn app.main:app --reload --host 0.0.0.0 --port %BACKEND_PORT%"
)

timeout /t 5 /nobreak >nul

REM Frontend
start "FRONTEND - Matriz Riesgos Plantas UI" cmd /k "cd /d "%FRONTEND_DIR%" && set VITE_APP_MODE=%VITE_APP_MODE% && set VITE_USE_MOCKS=%VITE_USE_MOCKS% && set VITE_API_BASE_URL=%VITE_API_BASE_URL% && set VITE_API_URL=%VITE_API_URL% && echo Frontend escuchando en http://0.0.0.0:%FRONTEND_PORT% && echo API configurada en %VITE_API_BASE_URL% && npm run dev -- --host 0.0.0.0 --port %FRONTEND_PORT%"

timeout /t 8 /nobreak >nul

echo.
echo ================================================================================
echo   URLS PARA VALIDAR
echo ================================================================================
echo.
echo Local:
echo   Frontend: http://localhost:%FRONTEND_PORT%
echo   Backend : http://localhost:%BACKEND_PORT%/health
echo.
echo Para compartir por VPN/red:
echo   Frontend: http://%LOCAL_IP%:%FRONTEND_PORT%
echo   Backend : http://%LOCAL_IP%:%BACKEND_PORT%/health
echo.
echo Si alguien no puede entrar, validar:
echo   1. Que este conectado a la VPN/red.
echo   2. Que Windows Firewall permita los puertos %FRONTEND_PORT% y %BACKEND_PORT%.
echo   3. Que el navegador del usuario abra http://%LOCAL_IP%:%FRONTEND_PORT%
echo.

echo Probando health local...
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { Invoke-RestMethod 'http://localhost:%BACKEND_PORT%/health' | ConvertTo-Json -Depth 5 } catch { Write-Host '[ADVERTENCIA] Aun no responde /health. Espera unos segundos y refresca.'; Write-Host $_.Exception.Message }"

echo.
echo Abriendo navegador local...
start "" "http://localhost:%FRONTEND_PORT%"

echo.
echo ================================================================================
echo   SERVIDORES LANZADOS
echo ================================================================================
echo Mant?n abiertas las ventanas BACKEND y FRONTEND mientras compartas la app.
echo Para detenerlos, cierra ambas ventanas o presiona Ctrl+C dentro de cada una.
echo.
echo URL para compartir:
echo   http://%LOCAL_IP%:%FRONTEND_PORT%
echo.
goto END_OK

:END_ERROR
echo.
echo ================================================================================
echo   NO SE PUDO LEVANTAR EL SERVIDOR
echo ================================================================================
echo Revisa los mensajes anteriores.
echo.

:END_OK
echo.
echo Presiona ENTER para cerrar este launcher. Los servidores quedan en sus ventanas.
pause >nul
endlocal
