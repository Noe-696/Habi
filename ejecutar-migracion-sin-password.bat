@echo off
chcp 65001 > nul
echo ============================================
echo EJECUTAR MIGRACION - Sin Solicitar Password
echo ============================================
echo.
echo Este script intentará ejecutar la migración usando pgAdmin o credenciales guardadas.
echo.
pause

echo Ejecutando migración...
echo.

REM Intentar con archivo .pgpass o credenciales guardadas
set PGPASSWORD=postgres
"C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -h localhost -p 5432 -d habitos_db -f database\migrations\003_add_admin_tables.sql

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ============================================
    echo MIGRACION EXITOSA
    echo ============================================
    echo.
    echo Verificando tablas creadas...
    echo.
    
    "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -h localhost -p 5432 -d habitos_db -c "SELECT COUNT(*) as categorias FROM habit_categories;"
    "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -h localhost -p 5432 -d habitos_db -c "SELECT COUNT(*) as retos FROM community_challenges;"
    "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -h localhost -p 5432 -d habitos_db -c "SELECT COUNT(*) as notificaciones FROM notifications;"
    
    echo.
    echo ¡Migracion completada! Ahora reinicia el servidor con: npm run dev
) else (
    echo.
    echo ============================================
    echo ERROR en la migración
    echo ============================================
    echo.
    echo La contraseña "postgres" no funciona.
    echo.
    echo Opciones:
    echo 1. Abre pgAdmin 4
    echo 2. Ve a Servers ^> PostgreSQL 17 ^> Databases ^> habitos_db
    echo 3. Click derecho ^> Query Tool
    echo 4. Abre el archivo: database\migrations\003_add_admin_tables.sql
    echo 5. Ejecuta todo el contenido (F5)
)

pause
