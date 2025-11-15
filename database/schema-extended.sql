-- ============================================
-- EXTENSIÓN DEL SCHEMA PARA CUMPLIR REQUISITOS DEL PROYECTO
-- HealthyHabits - Gestión de Hábitos
-- ============================================

-- ============================================
-- 1. ACTUALIZAR TABLA USERS - Añadir campos de perfil completo
-- ============================================
ALTER TABLE users
ADD COLUMN IF NOT EXISTS birth_date DATE,
ADD COLUMN IF NOT EXISTS city VARCHAR(255),
ADD COLUMN IF NOT EXISTS occupation VARCHAR(255),
ADD COLUMN IF NOT EXISTS terms_accepted BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS profile_active BOOLEAN DEFAULT TRUE;

-- ============================================
-- 2. TABLA: terms_and_conditions - Historial de términos
-- ============================================
CREATE TABLE IF NOT EXISTS terms_and_conditions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    version VARCHAR(20) NOT NULL UNIQUE,
    content TEXT NOT NULL,
    effective_date TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE terms_and_conditions IS 'Versiones de términos y condiciones de la plataforma';

-- ============================================
-- 3. TABLA: user_terms_acceptance - Registro de aceptación
-- ============================================
CREATE TABLE IF NOT EXISTS user_terms_acceptance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    terms_id UUID NOT NULL REFERENCES terms_and_conditions(id),
    accepted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45),
    
    UNIQUE(user_id, terms_id)
);

CREATE INDEX idx_user_terms_user_id ON user_terms_acceptance(user_id);

-- ============================================
-- 4. ACTUALIZAR TABLA HABITS - Campos adicionales según proyecto
-- ============================================
ALTER TABLE habits
ADD COLUMN IF NOT EXISTS goal_description TEXT,
ADD COLUMN IF NOT EXISTS frequency_type VARCHAR(20) DEFAULT 'daily' CHECK (frequency_type IN ('daily', 'weekly')),
ADD COLUMN IF NOT EXISTS start_date DATE DEFAULT CURRENT_DATE,
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive'));

-- ============================================
-- 5. ACTUALIZAR HABIT_ENTRIES - Nivel de satisfacción
-- ============================================
ALTER TABLE habit_entries
ADD COLUMN IF NOT EXISTS satisfaction_level INTEGER CHECK (satisfaction_level >= 1 AND satisfaction_level <= 5);

COMMENT ON COLUMN habit_entries.satisfaction_level IS 'Nivel de satisfacción del usuario (escala 1-5)';

-- ============================================
-- 6. TABLA: badges (insignias) - Sistema de logros
-- ============================================
CREATE TABLE IF NOT EXISTS badges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    icon_name VARCHAR(50),
    criteria JSONB NOT NULL, -- Criterios para obtener la insignia
    points_value INTEGER DEFAULT 0,
    created_by VARCHAR(128) REFERENCES users(uid) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE badges IS 'Insignias disponibles en el sistema';
COMMENT ON COLUMN badges.criteria IS 'JSON con criterios de obtención ej: {"streak_days": 7, "category": "health"}';

CREATE INDEX idx_badges_name ON badges(name);

-- ============================================
-- 7. TABLA: user_badges - Insignias obtenidas por usuarios
-- ============================================
CREATE TABLE IF NOT EXISTS user_badges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    badge_id UUID NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
    earned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(user_id, badge_id)
);

CREATE INDEX idx_user_badges_user_id ON user_badges(user_id);
CREATE INDEX idx_user_badges_badge_id ON user_badges(badge_id);

-- ============================================
-- 8. TABLA: user_levels - Sistema de niveles de progreso
-- ============================================
CREATE TABLE IF NOT EXISTS user_levels (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    level_name VARCHAR(50) NOT NULL UNIQUE,
    min_points INTEGER NOT NULL,
    max_points INTEGER NOT NULL,
    icon_name VARCHAR(50),
    benefits TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE user_levels IS 'Niveles de progreso: principiante, intermedio, experto, etc.';

-- Insertar niveles por defecto
INSERT INTO user_levels (level_name, min_points, max_points, icon_name) VALUES
('Principiante', 0, 99, 'Seedling'),
('Intermedio', 100, 499, 'Sprout'),
('Avanzado', 500, 999, 'TreeDeciduous'),
('Experto', 1000, 2499, 'TreePine'),
('Maestro', 2500, 9999, 'Trophy')
ON CONFLICT (level_name) DO NOTHING;

-- ============================================
-- 9. TABLA: community_challenges - Retos comunitarios
-- ============================================
CREATE TABLE IF NOT EXISTS community_challenges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    duration_days INTEGER NOT NULL CHECK (duration_days > 0),
    common_goal TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    max_participants INTEGER,
    created_by VARCHAR(128) REFERENCES users(uid) ON DELETE SET NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE community_challenges IS 'Retos grupales donde usuarios compiten o colaboran';

CREATE INDEX idx_community_challenges_status ON community_challenges(status);
CREATE INDEX idx_community_challenges_dates ON community_challenges(start_date, end_date);

-- ============================================
-- 10. TABLA: challenge_participants - Participantes en retos
-- ============================================
CREATE TABLE IF NOT EXISTS challenge_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    challenge_id UUID NOT NULL REFERENCES community_challenges(id) ON DELETE CASCADE,
    user_id VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completion_percentage DECIMAL(5,2) DEFAULT 0.00,
    ranking_position INTEGER,
    
    UNIQUE(challenge_id, user_id)
);

CREATE INDEX idx_challenge_participants_challenge_id ON challenge_participants(challenge_id);
CREATE INDEX idx_challenge_participants_user_id ON challenge_participants(user_id);
CREATE INDEX idx_challenge_participants_ranking ON challenge_participants(challenge_id, ranking_position);

-- ============================================
-- 11. TABLA: progress_reports - Estados de progreso
-- ============================================
CREATE TABLE IF NOT EXISTS progress_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    report_period_start DATE NOT NULL,
    report_period_end DATE NOT NULL,
    active_habits_count INTEGER DEFAULT 0,
    completion_by_category JSONB, -- {"health": 85.5, "productivity": 70.2}
    most_consistent_habit VARCHAR(255),
    least_consistent_habit VARCHAR(255),
    current_level VARCHAR(50),
    badges_earned INTEGER DEFAULT 0,
    total_points INTEGER DEFAULT 0,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE progress_reports IS 'Reportes de progreso consolidados generados a solicitud del usuario';

CREATE INDEX idx_progress_reports_user_id ON progress_reports(user_id);
CREATE INDEX idx_progress_reports_dates ON progress_reports(report_period_start, report_period_end);

-- ============================================
-- 12. TABLA: habit_categories - Categorías gestionadas por admin
-- ============================================
CREATE TABLE IF NOT EXISTS habit_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    icon_name VARCHAR(50),
    color VARCHAR(7), -- Código hexadecimal
    is_active BOOLEAN DEFAULT TRUE,
    created_by VARCHAR(128) REFERENCES users(uid) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE habit_categories IS 'Categorías predefinidas gestionadas por administradores';

-- Insertar categorías por defecto
INSERT INTO habit_categories (name, description, icon_name, color) VALUES
('Salud', 'Ejercicio, sueño, alimentación y bienestar físico', 'Heart', '#388E3C'),
('Estudio', 'Aprendizaje, lectura y desarrollo académico', 'BookOpen', '#1976D2'),
('Productividad', 'Organización, trabajo y gestión del tiempo', 'Briefcase', '#FFC107'),
('Finanzas', 'Ahorro, inversiones y gestión financiera personal', 'DollarSign', '#4CAF50'),
('Creatividad', 'Arte, música, escritura y expresión creativa', 'Palette', '#9C27B0'),
('Social', 'Relaciones, comunicación y vida social', 'Users', '#FF5722')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- 13. TABLA: notifications - Notificaciones del sistema
-- ============================================
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id VARCHAR(128) REFERENCES users(uid) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'challenge', 'achievement')),
    is_read BOOLEAN DEFAULT FALSE,
    sent_by VARCHAR(128) REFERENCES users(uid) ON DELETE SET NULL,
    is_massive BOOLEAN DEFAULT FALSE, -- TRUE si es notificación masiva
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE notifications IS 'Notificaciones para usuarios, incluye notificaciones masivas del admin';

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- ============================================
-- TRIGGERS ADICIONALES
-- ============================================

CREATE TRIGGER update_badges_updated_at BEFORE UPDATE ON badges
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_community_challenges_updated_at BEFORE UPDATE ON community_challenges
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_habit_categories_updated_at BEFORE UPDATE ON habit_categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- VISTAS ADICIONALES
-- ============================================

-- Vista: Ranking de usuarios por puntos
CREATE OR REPLACE VIEW user_ranking AS
SELECT 
    u.uid,
    u.display_name,
    u.xp AS points,
    ul.level_name,
    COUNT(DISTINCT ub.badge_id) AS badges_count,
    COUNT(DISTINCT h.id) AS active_habits,
    ROW_NUMBER() OVER (ORDER BY u.xp DESC) AS global_rank
FROM users u
LEFT JOIN user_levels ul ON u.xp >= ul.min_points AND u.xp <= ul.max_points
LEFT JOIN user_badges ub ON u.uid = ub.user_id
LEFT JOIN habits h ON u.uid = h.user_id AND h.status = 'active'
WHERE u.profile_active = TRUE
GROUP BY u.uid, u.display_name, u.xp, ul.level_name
ORDER BY u.xp DESC;

-- Vista: Estadísticas de retos comunitarios
CREATE OR REPLACE VIEW challenge_statistics AS
SELECT 
    cc.id,
    cc.name,
    cc.status,
    COUNT(DISTINCT cp.user_id) AS participants_count,
    AVG(cp.completion_percentage) AS avg_completion,
    MAX(cp.completion_percentage) AS top_completion,
    cc.start_date,
    cc.end_date
FROM community_challenges cc
LEFT JOIN challenge_participants cp ON cc.id = cp.challenge_id
GROUP BY cc.id, cc.name, cc.status, cc.start_date, cc.end_date;

-- Vista: Resumen de categorías con estadísticas
CREATE OR REPLACE VIEW category_statistics AS
SELECT 
    hc.id,
    hc.name,
    hc.description,
    hc.icon_name,
    COUNT(DISTINCT h.id) AS habits_count,
    COUNT(DISTINCT h.user_id) AS users_count,
    hc.is_active
FROM habit_categories hc
LEFT JOIN habits h ON h.category = hc.name
GROUP BY hc.id, hc.name, hc.description, hc.icon_name, hc.is_active;

-- ============================================
-- FUNCIÓN: Calcular nivel actual de un usuario
-- ============================================
CREATE OR REPLACE FUNCTION get_user_level(user_points INTEGER)
RETURNS VARCHAR AS $$
DECLARE
    level_name VARCHAR(50);
BEGIN
    SELECT ul.level_name INTO level_name
    FROM user_levels ul
    WHERE user_points >= ul.min_points AND user_points <= ul.max_points
    LIMIT 1;
    
    RETURN COALESCE(level_name, 'Principiante');
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- FUNCIÓN: Generar reporte de progreso automático
-- ============================================
CREATE OR REPLACE FUNCTION generate_progress_report(
    p_user_id VARCHAR(128),
    p_start_date DATE,
    p_end_date DATE
)
RETURNS UUID AS $$
DECLARE
    report_id UUID;
    active_habits INT;
    total_points INT;
    badges_count INT;
    user_level VARCHAR(50);
BEGIN
    -- Contar hábitos activos
    SELECT COUNT(*) INTO active_habits
    FROM habits WHERE user_id = p_user_id AND status = 'active';
    
    -- Obtener puntos y nivel
    SELECT xp INTO total_points FROM users WHERE uid = p_user_id;
    user_level := get_user_level(total_points);
    
    -- Contar insignias
    SELECT COUNT(*) INTO badges_count
    FROM user_badges WHERE user_id = p_user_id;
    
    -- Crear reporte
    INSERT INTO progress_reports (
        user_id, report_period_start, report_period_end,
        active_habits_count, current_level, badges_earned, total_points
    ) VALUES (
        p_user_id, p_start_date, p_end_date,
        active_habits, user_level, badges_count, total_points
    ) RETURNING id INTO report_id;
    
    RETURN report_id;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION generate_progress_report IS 'Genera un reporte de progreso para un usuario en un período específico';
