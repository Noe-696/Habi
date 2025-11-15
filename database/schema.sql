-- ============================================
-- Schema PostgreSQL para Hábitos App
-- Migración desde Firebase/Firestore
-- ============================================

-- Extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- TABLA: users
-- ============================================
CREATE TABLE users (
    uid VARCHAR(128) PRIMARY KEY,
    display_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    theme VARCHAR(20) DEFAULT 'light' CHECK (theme IN ('light', 'blue', 'pink')),
    xp INTEGER DEFAULT 0 CHECK (xp >= 0),
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    gender VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices para la tabla users
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- ============================================
-- TABLA: habits
-- ============================================
CREATE TABLE habits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    description TEXT,
    icon_name VARCHAR(50), -- Nombre del ícono de Lucide para referencia
    duration INTEGER NOT NULL CHECK (duration > 0), -- Duración en días
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices para la tabla habits
CREATE INDEX idx_habits_user_id ON habits(user_id);
CREATE INDEX idx_habits_category ON habits(category);

-- ============================================
-- TABLA: habit_entries
-- ============================================
CREATE TABLE habit_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    entry_date DATE NOT NULL,
    completed BOOLEAN DEFAULT FALSE,
    journal TEXT,
    is_extra BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Restricción única: una entrada por hábito por fecha (a menos que sea extra)
    CONSTRAINT unique_habit_date_entry UNIQUE (habit_id, entry_date, is_extra)
);

-- Índices para la tabla habit_entries
CREATE INDEX idx_habit_entries_habit_id ON habit_entries(habit_id);
CREATE INDEX idx_habit_entries_date ON habit_entries(entry_date);
CREATE INDEX idx_habit_entries_completed ON habit_entries(completed);

-- ============================================
-- TABLA: forum_categories
-- ============================================
CREATE TABLE forum_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    icon_name VARCHAR(50),
    created_by VARCHAR(128) REFERENCES users(uid) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices para la tabla forum_categories
CREATE INDEX idx_forum_categories_name ON forum_categories(name);

-- ============================================
-- TABLA: category_suggestions
-- ============================================
CREATE TABLE category_suggestions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_name VARCHAR(255) NOT NULL,
    description TEXT,
    requested_by VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by VARCHAR(128) REFERENCES users(uid) ON DELETE SET NULL,
    reviewed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices para la tabla category_suggestions
CREATE INDEX idx_category_suggestions_requested_by ON category_suggestions(requested_by);
CREATE INDEX idx_category_suggestions_status ON category_suggestions(status);

-- ============================================
-- TABLA: user_followed_categories
-- ============================================
CREATE TABLE user_followed_categories (
    user_id VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES forum_categories(id) ON DELETE CASCADE,
    followed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    PRIMARY KEY (user_id, category_id)
);

-- Índices para la tabla user_followed_categories
CREATE INDEX idx_user_followed_categories_user_id ON user_followed_categories(user_id);
CREATE INDEX idx_user_followed_categories_category_id ON user_followed_categories(category_id);

-- ============================================
-- TABLA: forum_messages
-- ============================================
CREATE TABLE forum_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id UUID NOT NULL REFERENCES forum_categories(id) ON DELETE CASCADE,
    author_id VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices para la tabla forum_messages
CREATE INDEX idx_forum_messages_category_id ON forum_messages(category_id);
CREATE INDEX idx_forum_messages_author_id ON forum_messages(author_id);
CREATE INDEX idx_forum_messages_created_at ON forum_messages(created_at DESC);

-- ============================================
-- TABLA: chat_history (Opcional - para persistir conversaciones AI)
-- ============================================
CREATE TABLE chat_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    suggestions JSONB, -- Almacenar sugerencias de hábitos en formato JSON
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices para la tabla chat_history
CREATE INDEX idx_chat_history_user_id ON chat_history(user_id);
CREATE INDEX idx_chat_history_created_at ON chat_history(created_at DESC);

-- ============================================
-- FUNCIONES Y TRIGGERS
-- ============================================

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_habits_updated_at BEFORE UPDATE ON habits
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_habit_entries_updated_at BEFORE UPDATE ON habit_entries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_forum_categories_updated_at BEFORE UPDATE ON forum_categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_category_suggestions_updated_at BEFORE UPDATE ON category_suggestions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- VISTAS ÚTILES
-- ============================================

-- Vista: Resumen de progreso de hábitos por usuario
CREATE OR REPLACE VIEW user_habit_progress AS
SELECT 
    h.user_id,
    h.id AS habit_id,
    h.name AS habit_name,
    h.category,
    h.duration,
    COUNT(he.id) AS total_entries,
    COUNT(CASE WHEN he.completed THEN 1 END) AS completed_entries,
    ROUND(
        (COUNT(CASE WHEN he.completed THEN 1 END)::NUMERIC / 
        NULLIF(COUNT(he.id), 0)) * 100, 
        2
    ) AS completion_percentage,
    MAX(he.entry_date) AS last_entry_date
FROM habits h
LEFT JOIN habit_entries he ON h.id = he.habit_id
GROUP BY h.id, h.user_id, h.name, h.category, h.duration;

-- Vista: Rachas actuales de hábitos
CREATE OR REPLACE VIEW current_streaks AS
WITH date_series AS (
    SELECT 
        he.habit_id,
        he.entry_date,
        he.completed,
        he.entry_date - ROW_NUMBER() OVER (
            PARTITION BY he.habit_id 
            ORDER BY he.entry_date
        )::INTEGER AS grp
    FROM habit_entries he
    WHERE he.completed = true
)
SELECT 
    habit_id,
    COUNT(*) AS streak_length,
    MIN(entry_date) AS streak_start,
    MAX(entry_date) AS streak_end
FROM date_series
GROUP BY habit_id, grp
ORDER BY streak_length DESC;

-- Vista: Estadísticas de usuarios
CREATE OR REPLACE VIEW user_statistics AS
SELECT 
    u.uid,
    u.display_name,
    u.xp,
    COUNT(DISTINCT h.id) AS total_habits,
    COUNT(DISTINCT he.id) AS total_entries,
    COUNT(DISTINCT CASE WHEN he.completed THEN he.id END) AS completed_entries,
    COUNT(DISTINCT fm.id) AS forum_messages_count
FROM users u
LEFT JOIN habits h ON u.uid = h.user_id
LEFT JOIN habit_entries he ON h.id = he.habit_id
LEFT JOIN forum_messages fm ON u.uid = fm.author_id
GROUP BY u.uid, u.display_name, u.xp;

-- ============================================
-- DATOS INICIALES (OPCIONAL)
-- ============================================

-- Comentarios sobre la migración
COMMENT ON TABLE users IS 'Usuarios de la aplicación - migrado desde Firestore';
COMMENT ON TABLE habits IS 'Hábitos creados por los usuarios';
COMMENT ON TABLE habit_entries IS 'Entradas diarias para el seguimiento de hábitos';
COMMENT ON TABLE forum_categories IS 'Categorías del foro comunitario';
COMMENT ON TABLE forum_messages IS 'Mensajes publicados en el foro';
COMMENT ON TABLE category_suggestions IS 'Sugerencias de nuevas categorías por usuarios';
COMMENT ON TABLE user_followed_categories IS 'Relación muchos a muchos entre usuarios y categorías seguidas';
COMMENT ON TABLE chat_history IS 'Historial de conversaciones con el asistente AI';
