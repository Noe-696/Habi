@echo off
echo ============================================
echo Aplicando Migracion 003: Tablas Admin
echo ============================================
echo.
echo Tablas que se crearan:
echo   1. habit_categories (Categorias de habitos)
echo   2. community_challenges (Retos comunitarios)
echo   3. challenge_participants (Participantes de retos)
echo   4. notifications (Sistema de notificaciones)
echo.
echo Por favor ingresa la contraseña de PostgreSQL cuando se solicite
echo Password predeterminado: postgres
echo.

psql -U postgres -d habitos_db -f "database\migrations\003_add_admin_tables.sql"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ============================================
    echo Migracion aplicada exitosamente!
    echo ============================================
    echo.
    echo Las siguientes funcionalidades ya estan disponibles:
    echo   - Gestion de categorias de habitos
    echo   - Creacion de retos comunitarios
    echo   - Sistema de notificaciones
    echo.
) else (
    echo.
    echo ============================================
    echo Error al aplicar la migracion
    echo ============================================
    echo.
    echo Si el error dice que las tablas ya existen, puedes ignorarlo.
    echo.
)

pause
