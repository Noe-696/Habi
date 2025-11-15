-- ============================================
-- Migración: Agregar tablas para funcionalidades admin
-- Fecha: 2025-11-14
-- Descripción: Crea tablas para categorías, retos comunitarios y notificaciones
-- ============================================

-- Habilitar extensión UUID si no existe
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLA: habit_categories
-- Categorías predefinidas para hábitos
-- ============================================
CREATE TABLE IF NOT EXISTS habit_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    icon_name VARCHAR(50) DEFAULT 'Folder',
    color VARCHAR(20) DEFAULT '#388E3C',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices para habit_categories
CREATE INDEX IF NOT EXISTS idx_habit_categories_name ON habit_categories(name);
CREATE INDEX IF NOT EXISTS idx_habit_categories_is_active ON habit_categories(is_active);

-- ============================================
-- TABLA: community_challenges
-- Retos comunitarios para todos los usuarios
-- ============================================
CREATE TABLE IF NOT EXISTS community_challenges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    goal_description TEXT NOT NULL,
    target_value INTEGER NOT NULL CHECK (target_value > 0),
    current_value INTEGER DEFAULT 0 CHECK (current_value >= 0),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN DEFAULT true,
    reward_xp INTEGER DEFAULT 0 CHECK (reward_xp >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT valid_date_range CHECK (end_date >= start_date)
);

-- Índices para community_challenges
CREATE INDEX IF NOT EXISTS idx_community_challenges_is_active ON community_challenges(is_active);
CREATE INDEX IF NOT EXISTS idx_community_challenges_dates ON community_challenges(start_date, end_date);

-- ============================================
-- TABLA: challenge_participants
-- Relación entre usuarios y retos comunitarios
-- ============================================
CREATE TABLE IF NOT EXISTS challenge_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    challenge_id UUID NOT NULL REFERENCES community_challenges(id) ON DELETE CASCADE,
    user_id VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    contribution INTEGER DEFAULT 0,
    completed BOOLEAN DEFAULT false,
    UNIQUE(challenge_id, user_id)
);

-- Índices para challenge_participants
CREATE INDEX IF NOT EXISTS idx_challenge_participants_challenge ON challenge_participants(challenge_id);
CREATE INDEX IF NOT EXISTS idx_challenge_participants_user ON challenge_participants(user_id);

-- ============================================
-- TABLA: notifications
-- Sistema de notificaciones para usuarios
-- ============================================
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'alert')),
    target_audience VARCHAR(50) DEFAULT 'all' CHECK (target_audience IN ('all', 'active', 'inactive', 'admins')),
    recipient_count INTEGER DEFAULT 0,
    created_by VARCHAR(128) REFERENCES users(uid) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices para notifications
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_target ON notifications(target_audience);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);

-- ============================================
-- DATOS INICIALES: Categorías predefinidas
-- ============================================
INSERT INTO habit_categories (name, description, icon_name, color) VALUES
    ('Salud', 'Hábitos relacionados con salud física y bienestar', 'Heart', '#E91E63'),
    ('Ejercicio', 'Actividad física y deportes', 'Dumbbell', '#F44336'),
    ('Alimentación', 'Nutrición y dieta saludable', 'Apple', '#4CAF50'),
    ('Productividad', 'Trabajo y eficiencia personal', 'Zap', '#2196F3'),
    ('Estudio', 'Aprendizaje y educación', 'BookOpen', '#9C27B0'),
    ('Finanzas', 'Gestión de dinero y ahorro', 'DollarSign', '#FFC107'),
    ('Social', 'Relaciones y conexiones sociales', 'Users', '#00BCD4'),
    ('Mindfulness', 'Meditación y atención plena', 'Brain', '#673AB7'),
    ('Creatividad', 'Arte y expresión creativa', 'Palette', '#FF5722'),
    ('Hogar', 'Tareas domésticas y organización', 'Home', '#795548')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- DATOS INICIALES: Retos Comunitarios de Ejemplo
-- ============================================
INSERT INTO community_challenges (name, description, goal_description, target_value, current_value, start_date, end_date, reward_xp, is_active) VALUES
    (
        '🏃 Reto de Noviembre: 1000 Kilómetros',
        'Sumemos entre todos 1000 kilómetros caminando, corriendo o en bicicleta este mes',
        'Kilómetros recorridos en total por la comunidad',
        1000,
        0,
        CURRENT_DATE,
        CURRENT_DATE + INTERVAL '30 days',
        500,
        true
    ),
    (
        '📚 Maratón de Lectura',
        'Leamos juntos 100 libros como comunidad antes de fin de año',
        'Libros completados por todos los participantes',
        100,
        0,
        CURRENT_DATE,
        CURRENT_DATE + INTERVAL '60 days',
        300,
        true
    ),
    (
        '💧 Hidratación Total',
        'Bebamos 10,000 litros de agua entre todos este mes',
        'Litros de agua consumidos por la comunidad',
        10000,
        0,
        CURRENT_DATE - INTERVAL '15 days',
        CURRENT_DATE + INTERVAL '15 days',
        200,
        true
    ),
    (
        '🧘 Meditación Comunitaria',
        'Acumulemos 500 horas de meditación como comunidad',
        'Horas totales de meditación de todos los usuarios',
        500,
        0,
        CURRENT_DATE,
        CURRENT_DATE + INTERVAL '45 days',
        400,
        true
    ),
    (
        '🌱 Hábitos Verdes',
        'Realicemos 1000 acciones ecológicas este mes (reciclar, plantar, etc.)',
        'Acciones ecológicas realizadas en total',
        1000,
        0,
        CURRENT_DATE - INTERVAL '5 days',
        CURRENT_DATE + INTERVAL '25 days',
        350,
        true
    )
ON CONFLICT DO NOTHING;

-- ============================================
-- DATOS INICIALES: Notificaciones de Bienvenida
-- ============================================
INSERT INTO notifications (title, message, type, target_audience, recipient_count) VALUES
    (
        '🎉 ¡Bienvenido a HealthyHabits!',
        'Gracias por unirte a nuestra comunidad. Comienza creando tu primer hábito y participa en nuestros retos comunitarios para ganar puntos.',
        'info',
        'all',
        0
    ),
    (
        '🏆 Nuevos Retos Disponibles',
        'Hemos lanzado 5 nuevos retos comunitarios. ¡Únete ahora y compite con otros usuarios para alcanzar las metas!',
        'success',
        'active',
        0
    ),
    (
        '⭐ Sistema de Insignias Activado',
        'Ahora puedes ganar insignias por completar hábitos y participar en retos. Revisa tu perfil para ver tu progreso.',
        'info',
        'all',
        0
    ),
    (
        '📊 Nuevos Reportes Disponibles',
        'Consulta tus estadísticas detalladas en la sección de Reportes. Descubre tu progreso y áreas de mejora.',
        'info',
        'active',
        0
    )
ON CONFLICT DO NOTHING;

-- ============================================
-- TRIGGERS para updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_habit_categories_updated_at BEFORE UPDATE ON habit_categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_community_challenges_updated_at BEFORE UPDATE ON community_challenges
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON notifications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- VERIFICACIÓN: Mostrar tablas creadas
-- ============================================
\echo '============================================'
\echo 'Tablas creadas exitosamente:'
\echo '============================================'
\dt habit_categories
\dt community_challenges
\dt challenge_participants
\dt notifications

\echo ''
\echo '============================================'
\echo 'Categorías iniciales creadas:'
\echo '============================================'
SELECT name, color, icon_name FROM habit_categories ORDER BY name;
