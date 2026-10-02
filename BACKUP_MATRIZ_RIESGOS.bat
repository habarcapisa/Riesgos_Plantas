$batPath = "C:\dev\BACKUP_MATRIZ_RIESGOS.bat"

@'
@echo off
setlocal enabledelayedexpansion

title BACKUP - Matriz Riesgos Plantas

echo.
echo ============================================================
echo  BACKUP SEGURO - MATRIZ RIESGOS PLANTAS
echo ============================================================
echo.

set "SOURCE_DIR=C:\dev\matriz-riesgos-plantas"

for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd_HHmmss"') do set "STAMP=%%i"

set "BACKUP_DIR=C:\dev\matriz-riesgos-plantas_BACKUP_%STAMP%"

echo Proyecto origen:
echo %SOURCE_DIR%
echo.
echo Copia destino:
echo %BACKUP_DIR%
echo.

if not exist "%SOURCE_DIR%" (
    echo ERROR: No existe la carpeta origen:
    echo %SOURCE_DIR%
    echo.
    pause
    exit /b 1
)

echo Creando copia completa del proyecto...
echo.

robocopy "%SOURCE_DIR%" "%BACKUP_DIR%" /E /XD node_modules .venv __pycache__ .git .pytest_cache .mypy_cache dist build /XF *.pyc /R:2 /W:2

set "RC=%ERRORLEVEL%"

echo.
echo ============================================================
echo  RESULTADO ROBOCOPY: %RC%
echo ============================================================
echo.

if %RC% GEQ 8 (
    echo ERROR: Robocopy reporto un problema serio.
    echo Revisa los mensajes anteriores.
    echo.
    pause
    exit /b 1
)

echo Backup creado correctamente.
echo.
echo Carpeta creada:
echo %BACKUP_DIR%
echo.
echo IMPORTANTE:
echo - No se copio .git
echo - No se copiaron node_modules
echo - No se copio .venv
echo - No se copiaron caches ni builds
echo - Si Antigravity rompe algo, puedes regresar a esta copia
echo.

echo Presiona una tecla para cerrar.
pause

endlocal
'@ | Set-Content -Path $batPath -Encoding ASCII

Write-Host ""
Write-Host "Archivo .bat creado correctamente:" -ForegroundColor Green
Write-Host $batPath -ForegroundColor Cyan
Write-Host ""
Write-Host "Ahora ejecutalo con este comando:" -ForegroundColor Yellow
Write-Host "& `"$batPath`"" -ForegroundColor Cyan
Write-Host ""