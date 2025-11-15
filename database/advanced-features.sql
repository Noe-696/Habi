-- ============================================
-- DIAGRAMA DE RELACIONES (Comentarios)
-- ============================================

/*
DIAGRAMA ER:

┌─────────────────────┐
│      USERS          │
├─────────────────────┤
│ uid (PK)            │
│ display_name        │
│ email               │
│ theme               │
│ xp                  │
│ role                │
│ gender              │
│ created_at          │
│ updated_at          │
└─────────────────────┘
          │
          │ 1:N
          ▼
┌─────────────────────┐
│      HABITS         │
├─────────────────────┤
│ id (PK)             │
│ user_id (FK)        │───┐
│ name                │   │
│ category            │   │
│ description         │   │
│ icon_name           │   │
│ duration            │   │
│ created_at          │   │
│ updated_at          │   │
└─────────────────────┘   │
          │               │
          │ 1:N           │
          ▼               │
┌─────────────────────┐   │
│   HABIT_ENTRIES     │   │
├─────────────────────┤   │
│ id (PK)             │   │
│ habit_id (FK)       │───┘
│ entry_date          │
│ completed           │
│ journal             │
│ is_extra            │
│ created_at          │
│ updated_at          │
└─────────────────────┘


┌─────────────────────┐
│  FORUM_CATEGORIES   │
├─────────────────────┤
│ id (PK)             │
│ name                │
│ description         │
│ icon_name           │
│ created_by (FK)     │
│ created_at          │
│ updated_at          │
└─────────────────────┘
          │
          │ 1:N
          ▼
┌─────────────────────┐
│  FORUM_MESSAGES     │
├─────────────────────┤
│ id (PK)             │
│ category_id (FK)    │
│ author_id (FK)      │
│ content             │
│ created_at          │
└─────────────────────┘


┌──────────────────────────┐
│  USER_FOLLOWED_CATEGORIES│
├──────────────────────────┤
│ user_id (PK, FK)         │
│ category_id (PK, FK)     │
│ followed_at              │
└──────────────────────────┘


┌─────────────────────┐
│ CATEGORY_SUGGESTIONS│
├─────────────────────┤
│ id (PK)             │
│ category_name       │
│ description         │
│ requested_by (FK)   │
│ status              │
│ reviewed_by (FK)    │
│ reviewed_at         │
│ created_at          │
│ updated_at          │
└─────────────────────┘


┌─────────────────────┐
│   CHAT_HISTORY      │
├─────────────────────┤
│ id (PK)             │
│ user_id (FK)        │
│ role                │
│ content             │
│ suggestions (JSONB) │
│ created_at          │
└─────────────────────┘

*/

-- ============================================
-- FUNCIONES ADICIONALES ÚTILES
-- ============================================

-- Función para calcular el XP basado en hábitos completados
CREATE OR REPLACE FUNCTION calculate_user_xp(p_user_id VARCHAR)
RETURNS INTEGER AS $$
DECLARE
    total_xp INTEGER;
BEGIN
    SELECT COALESCE(COUNT(CASE WHEN he.completed THEN 1 END) * 10, 0)
    INTO total_xp
    FROM habits h
    LEFT JOIN habit_entries he ON h.id = he.habit_id
    WHERE h.user_id = p_user_id;
    
    RETURN total_xp;
END;
$$ LANGUAGE plpgsql;

-- Función para obtener la racha actual de un hábito
CREATE OR REPLACE FUNCTION get_current_streak(p_habit_id UUID)
RETURNS INTEGER AS $$
DECLARE
    streak_count INTEGER := 0;
    check_date DATE := CURRENT_DATE;
    is_completed BOOLEAN;
BEGIN
    LOOP
        SELECT completed INTO is_completed
        FROM habit_entries
        WHERE habit_id = p_habit_id 
        AND entry_date = check_date
        LIMIT 1;
        
        IF is_completed IS NULL OR is_completed = FALSE THEN
            EXIT;
        END IF;
        
        streak_count := streak_count + 1;
        check_date := check_date - INTERVAL '1 day';
    END LOOP;
    
    RETURN streak_count;
END;
$$ LANGUAGE plpgsql;

-- Función para obtener el rango de un usuario basado en sus logros
CREATE OR REPLACE FUNCTION get_user_rank(p_user_id VARCHAR)
RETURNS TABLE(
    rank_name VARCHAR,
    current_xp INTEGER,
    next_rank_xp INTEGER
) AS $$
BEGIN
    RETURN QUERY
    WITH user_xp AS (
        SELECT calculate_user_xp(p_user_id) as xp
    ),
    ranks AS (
        SELECT * FROM (VALUES
            ('Novato', 0, 100),
            ('Aprendiz', 100, 250),
            ('Competente', 250, 500),
            ('Experto', 500, 1000),
            ('Maestro', 1000, 2500),
            ('Leyenda', 2500, 999999)
        ) AS r(name, min_xp, max_xp)
    )
    SELECT 
        r.name::VARCHAR,
        ux.xp::INTEGER,
        r.max_xp::INTEGER
    FROM user_xp ux
    CROSS JOIN ranks r
    WHERE ux.xp >= r.min_xp AND ux.xp < r.max_xp
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar XP automáticamente cuando se completa una entrada
CREATE OR REPLACE FUNCTION update_user_xp_on_entry()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.completed = TRUE AND (OLD.completed IS NULL OR OLD.completed = FALSE) THEN
        UPDATE users
        SET xp = xp + 10
        WHERE uid = (
            SELECT user_id FROM habits WHERE id = NEW.habit_id
        );
    ELSIF NEW.completed = FALSE AND OLD.completed = TRUE THEN
        UPDATE users
        SET xp = GREATEST(xp - 10, 0)
        WHERE uid = (
            SELECT user_id FROM habits WHERE id = NEW.habit_id
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_xp_on_entry
AFTER INSERT OR UPDATE ON habit_entries
FOR EACH ROW
EXECUTE FUNCTION update_user_xp_on_entry();

-- ============================================
-- PROCEDIMIENTOS ALMACENADOS
-- ============================================

-- Procedimiento para crear un hábito completo con su primera entrada
CREATE OR REPLACE PROCEDURE create_habit_with_entry(
    p_user_id VARCHAR,
    p_name VARCHAR,
    p_category VARCHAR,
    p_description TEXT,
    p_icon_name VARCHAR,
    p_duration INTEGER,
    p_first_entry_date DATE DEFAULT CURRENT_DATE,
    p_first_entry_completed BOOLEAN DEFAULT FALSE
)
LANGUAGE plpgsql
AS $$
DECLARE
    new_habit_id UUID;
BEGIN
    -- Insertar hábito
    INSERT INTO habits (user_id, name, category, description, icon_name, duration)
    VALUES (p_user_id, p_name, p_category, p_description, p_icon_name, p_duration)
    RETURNING id INTO new_habit_id;
    
    -- Insertar primera entrada
    INSERT INTO habit_entries (habit_id, entry_date, completed)
    VALUES (new_habit_id, p_first_entry_date, p_first_entry_completed);
    
    RAISE NOTICE 'Hábito creado con ID: %', new_habit_id;
END;
$$;

-- Procedimiento para limpiar entradas antiguas (opcional, para mantenimiento)
CREATE OR REPLACE PROCEDURE cleanup_old_entries(p_days_to_keep INTEGER DEFAULT 365)
LANGUAGE plpgsql
AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM habit_entries
    WHERE entry_date < CURRENT_DATE - INTERVAL '1 day' * p_days_to_keep;
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RAISE NOTICE 'Eliminadas % entradas antiguas', deleted_count;
END;
$$;

-- ============================================
-- ÍNDICES ADICIONALES PARA OPTIMIZACIÓN
-- ============================================

-- Índice para búsqueda de texto completo en hábitos
CREATE INDEX idx_habits_name_trgm ON habits USING gin(name gin_trgm_ops);
CREATE INDEX idx_habits_description_trgm ON habits USING gin(description gin_trgm_ops);

-- Índice compuesto para queries comunes
CREATE INDEX idx_habit_entries_habit_date ON habit_entries(habit_id, entry_date DESC);
CREATE INDEX idx_habit_entries_completed_date ON habit_entries(completed, entry_date DESC);

-- Índice parcial para entradas completadas
CREATE INDEX idx_habit_entries_completed_only ON habit_entries(habit_id, entry_date) 
WHERE completed = true;

-- ============================================
-- POLÍTICAS DE SEGURIDAD (Row Level Security)
-- ============================================

-- Habilitar RLS en tablas sensibles
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE habit_entries ENABLE ROW LEVEL SECURITY;

-- Política: Los usuarios solo pueden ver sus propios datos
CREATE POLICY user_own_data ON users
    FOR ALL
    USING (uid = current_setting('app.current_user_id', TRUE)::VARCHAR);

CREATE POLICY user_own_habits ON habits
    FOR ALL
    USING (user_id = current_setting('app.current_user_id', TRUE)::VARCHAR);

-- Política: Los admins pueden ver todo
CREATE POLICY admin_all_access ON users
    FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE uid = current_setting('app.current_user_id', TRUE)::VARCHAR 
            AND role = 'admin'
        )
    );

-- ============================================
-- COMENTARIOS EN COLUMNAS
-- ============================================

COMMENT ON COLUMN users.uid IS 'ID único del usuario de Firebase Auth';
COMMENT ON COLUMN users.xp IS 'Puntos de experiencia acumulados';
COMMENT ON COLUMN users.theme IS 'Tema de la interfaz: light, blue, pink';

COMMENT ON COLUMN habits.duration IS 'Duración del reto en días';
COMMENT ON COLUMN habits.icon_name IS 'Nombre del ícono de Lucide React';

COMMENT ON COLUMN habit_entries.is_extra IS 'Entrada adicional para el mismo día';
COMMENT ON COLUMN habit_entries.journal IS 'Nota personal del usuario sobre el día';

COMMENT ON COLUMN forum_messages.content IS 'Contenido del mensaje (no editable después de crear)';
