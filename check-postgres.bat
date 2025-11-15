@echo off
echo ========================================
echo Verificacion de PostgreSQL
echo ========================================
echo.

REM Intentar conectar a PostgreSQL
echo Verificando si PostgreSQL esta corriendo...
echo.

REM Buscar en puertos comunes
netstat -ano | findstr :5432 >nul
if %errorlevel% == 0 (
    echo [OK] PostgreSQL esta corriendo en el puerto 5432
    echo.
) else (
    echo [ERROR] PostgreSQL NO esta corriendo
    echo.
    echo Para iniciar PostgreSQL:
    echo 1. Abre "Servicios" ^(services.msc^)
    echo 2. Busca "postgresql-x64-17" o similar
    echo 3. Click derecho - Iniciar
    echo.
    echo O ejecuta como administrador:
    echo   net start postgresql-x64-17
    echo.
    pause
    exit /b 1
)

echo Instrucciones:
echo - Si PostgreSQL esta corriendo, la app deberia funcionar
echo - Si NO esta corriendo, inicia el servicio o la app usara Firestore
echo.
pause
