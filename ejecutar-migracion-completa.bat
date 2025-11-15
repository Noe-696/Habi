@echo off
echo ============================================
echo SOLUCION RAPIDA - Ejecutar directamente
echo ============================================
echo.
echo Este script ejecutara la migracion directamente.
echo.
echo Password de PostgreSQL: postgres
echo.
pause

cd /d "%~dp0"

echo.
echo Ejecutando migracion...
echo.

"C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -d habitos_db -f "database\migrations\003_add_admin_tables.sql"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ============================================
    echo EXITO! Migracion completada
    echo ============================================
    echo.
    echo Verificando tablas creadas...
    echo.
    "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -d habitos_db -c "SELECT COUNT(*) as categorias FROM habit_categories;"
    "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -d habitos_db -c "SELECT COUNT(*) as retos FROM community_challenges;"
    "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -d habitos_db -c "SELECT COUNT(*) as notificaciones FROM notifications;"
    echo.
    echo ============================================
    echo Datos cargados correctamente!
    echo Ahora reinicia el servidor: npm run dev
    echo ============================================
) else (
    echo.
    echo ============================================
    echo ERROR en la migracion
    echo ============================================
    echo.
    echo Posibles causas:
    echo 1. PostgreSQL no esta en C:\Program Files\PostgreSQL\17\
    echo 2. La base de datos habitos_db no existe
    echo 3. Las tablas ya existen
    echo.
    echo Intenta ejecutar manualmente:
    echo psql -U postgres -d habitos_db -f database\migrations\003_add_admin_tables.sql
    echo.
)

pause
