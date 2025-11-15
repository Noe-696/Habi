@echo off
echo ============================================
echo Verificando tablas de la base de datos
echo ============================================
echo.

psql -U postgres -d habitos_db -c "\dt habit_categories"
psql -U postgres -d habitos_db -c "\dt community_challenges"
psql -U postgres -d habitos_db -c "\dt challenge_participants"
psql -U postgres -d habitos_db -c "\dt notifications"

echo.
echo ============================================
echo Contando registros en las tablas
echo ============================================
echo.

psql -U postgres -d habitos_db -c "SELECT COUNT(*) as categorias FROM habit_categories;"
psql -U postgres -d habitos_db -c "SELECT COUNT(*) as retos FROM community_challenges;"
psql -U postgres -d habitos_db -c "SELECT COUNT(*) as notificaciones FROM notifications;"

echo.
echo ============================================
pause
