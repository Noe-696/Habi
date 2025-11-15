-- ============================================
-- Script de Migración de Datos
-- Firebase/Firestore -> PostgreSQL
-- ============================================

-- Este script proporciona queries de ejemplo para migrar datos
-- Nota: Necesitarás exportar tus datos de Firestore primero

-- ============================================
-- PASO 1: Exportar datos de Firestore
-- ============================================
-- Usa Firebase CLI para exportar:
-- firebase firestore:export gs://[YOUR_BUCKET]/export
-- 
-- O usa el script de Node.js incluido en migration-script.js

-- ============================================
-- PASO 2: Migrar Usuarios
-- ============================================
-- Formato esperado del JSON exportado de Firestore:
-- {
--   "uid": "...",
--   "displayName": "...",
--   "email": "...",
--   "theme": "light",
--   "xp": 0,
--   "role": "user",
--   "gender": "..."
-- }

-- Ejemplo de INSERT (necesitarás adaptar según tus datos):
/*
INSERT INTO users (uid, display_name, email, theme, xp, role, gender)
VALUES 
    ('user123', 'John Doe', 'john@example.com', 'light', 0, 'user', 'male'),
    ('user456', 'Jane Smith', 'jane@example.com', 'blue', 150, 'user', 'female');
*/

-- ============================================
-- PASO 3: Migrar Hábitos y Entradas
-- ============================================
-- En Firestore, los hábitos están anidados en el documento del usuario
-- Necesitas normalizarlos en PostgreSQL

-- Ejemplo de migración de hábitos:
/*
INSERT INTO habits (id, user_id, name, category, description, icon_name, duration)
VALUES 
    (uuid_generate_v4(), 'user123', 'Meditar diariamente', 'Health', 'Meditar 10 minutos cada mañana', 'brain', 30),
    (uuid_generate_v4(), 'user123', 'Leer 30 minutos', 'Productivity', 'Leer libros de desarrollo personal', 'book', 21);
*/

-- Ejemplo de migración de entradas de hábitos:
/*
INSERT INTO habit_entries (habit_id, entry_date, completed, journal, is_extra)
VALUES 
    ('habit-uuid-1', '2024-11-01', true, 'Me sentí muy relajado hoy', false),
    ('habit-uuid-1', '2024-11-02', true, NULL, false),
    ('habit-uuid-1', '2024-11-03', false, 'No tuve tiempo', false);
*/

-- ============================================
-- QUERIES ÚTILES POST-MIGRACIÓN
-- ============================================

-- Verificar el número de usuarios migrados
-- SELECT COUNT(*) FROM users;

-- Verificar hábitos por usuario
-- SELECT u.display_name, COUNT(h.id) as total_habits
-- FROM users u
-- LEFT JOIN habits h ON u.uid = h.user_id
-- GROUP BY u.uid, u.display_name;

-- Verificar entradas de hábitos
-- SELECT h.name, COUNT(he.id) as total_entries
-- FROM habits h
-- LEFT JOIN habit_entries he ON h.id = he.habit_id
-- GROUP BY h.id, h.name;

-- ============================================
-- LIMPIEZA Y VALIDACIÓN
-- ============================================

-- Encontrar usuarios sin hábitos
-- SELECT u.uid, u.display_name
-- FROM users u
-- LEFT JOIN habits h ON u.uid = h.user_id
-- WHERE h.id IS NULL;

-- Encontrar hábitos sin entradas
-- SELECT h.id, h.name, h.user_id
-- FROM habits h
-- LEFT JOIN habit_entries he ON h.id = he.habit_id
-- WHERE he.id IS NULL;

-- Validar integridad referencial
-- SELECT 
--     'habit_entries' as table_name,
--     COUNT(*) as orphaned_records
-- FROM habit_entries he
-- LEFT JOIN habits h ON he.habit_id = h.id
-- WHERE h.id IS NULL;
