const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'habitos_db',
  user: 'postgres',
  password: 'postgres'
});

async function fixTables() {
  const client = await pool.connect();
  
  try {
    console.log('✅ Conectado a PostgreSQL\n');
    console.log('🔧 Arreglando tablas...\n');
    
    // 1. Agregar goal_description a community_challenges
    try {
      await client.query(`
        ALTER TABLE community_challenges 
        ADD COLUMN IF NOT EXISTS goal_description TEXT NOT NULL DEFAULT 'Meta del reto'
      `);
      console.log('✅ Agregada columna goal_description a community_challenges');
    } catch (e) {
      console.log('⚠️  goal_description ya existe o error:', e.message);
    }
    
    // 2. Agregar target_audience y recipient_count a notifications
    try {
      await client.query(`
        ALTER TABLE notifications 
        ADD COLUMN IF NOT EXISTS target_audience VARCHAR(50) DEFAULT 'all',
        ADD COLUMN IF NOT EXISTS recipient_count INTEGER DEFAULT 0
      `);
      console.log('✅ Agregadas columnas target_audience y recipient_count a notifications');
    } catch (e) {
      console.log('⚠️  Columnas ya existen o error:', e.message);
    }
    
    // 3. Insertar retos comunitarios
    console.log('\n📥 Insertando retos comunitarios...');
    const challengesInsert = await client.query(`
      INSERT INTO community_challenges (name, description, goal_description, target_value, current_value, start_date, end_date, reward_xp, is_active) VALUES
        ('🏃 Reto de Noviembre: 1000 Kilómetros', 'Sumemos entre todos 1000 kilómetros caminando, corriendo o en bicicleta este mes', 'Kilómetros recorridos en total por la comunidad', 1000, 0, CURRENT_DATE, CURRENT_DATE + INTERVAL '30 days', 500, true),
        ('📚 Maratón de Lectura', 'Leamos juntos 100 libros como comunidad antes de fin de año', 'Libros completados por todos los participantes', 100, 0, CURRENT_DATE, CURRENT_DATE + INTERVAL '60 days', 300, true),
        ('💧 Hidratación Total', 'Bebamos 10,000 litros de agua entre todos este mes', 'Litros de agua consumidos por la comunidad', 10000, 0, CURRENT_DATE - INTERVAL '15 days', CURRENT_DATE + INTERVAL '15 days', 200, true),
        ('🧘 Meditación Comunitaria', 'Acumulemos 500 horas de meditación como comunidad', 'Horas totales de meditación de todos los usuarios', 500, 0, CURRENT_DATE, CURRENT_DATE + INTERVAL '45 days', 400, true),
        ('🌱 Hábitos Verdes', 'Realicemos 1000 acciones ecológicas este mes (reciclar, plantar, etc.)', 'Acciones ecológicas realizadas en total', 1000, 0, CURRENT_DATE - INTERVAL '5 days', CURRENT_DATE + INTERVAL '25 days', 350, true)
      ON CONFLICT DO NOTHING
      RETURNING id
    `);
    console.log(`✅ Insertados ${challengesInsert.rows.length} retos comunitarios`);
    
    // 4. Insertar notificaciones de bienvenida
    console.log('\n📥 Insertando notificaciones...');
    const notifsInsert = await client.query(`
      INSERT INTO notifications (title, message, type, target_audience, recipient_count, is_massive) VALUES
        ('🎉 ¡Bienvenido a HealthyHabits!', 'Gracias por unirte a nuestra comunidad. Comienza creando tu primer hábito y participa en nuestros retos comunitarios para ganar puntos.', 'info', 'all', 0, true),
        ('🏆 Nuevos Retos Disponibles', 'Hemos lanzado 5 nuevos retos comunitarios. ¡Únete ahora y compite con otros usuarios para alcanzar las metas!', 'success', 'active', 0, true),
        ('⭐ Sistema de Insignias Activado', 'Ahora puedes ganar insignias por completar hábitos y participar en retos. Revisa tu perfil para ver tu progreso.', 'info', 'all', 0, true),
        ('📊 Nuevos Reportes Disponibles', 'Consulta tus estadísticas detalladas en la sección de Reportes. Descubre tu progreso y áreas de mejora.', 'info', 'active', 0, true)
      RETURNING id
    `);
    console.log(`✅ Insertadas ${notifsInsert.rows.length} notificaciones`);
    
    // 5. Agregar más categorías si faltan
    console.log('\n📥 Agregando categorías faltantes...');
    const categoriesInsert = await client.query(`
      INSERT INTO habit_categories (name, description, icon_name, color) VALUES
        ('Ejercicio', 'Actividad física y deportes', 'Dumbbell', '#F44336'),
        ('Alimentación', 'Nutrición y dieta saludable', 'Apple', '#4CAF50'),
        ('Social', 'Relaciones y conexiones sociales', 'Users', '#00BCD4'),
        ('Mindfulness', 'Meditación y atención plena', 'Brain', '#673AB7'),
        ('Hogar', 'Tareas domésticas y organización', 'Home', '#795548')
      ON CONFLICT (name) DO NOTHING
      RETURNING id
    `);
    console.log(`✅ Insertadas ${categoriesInsert.rows.length} nuevas categorías`);
    
    // Verificar resultado final
    console.log('\n📊 Estado final:');
    const catCount = await client.query('SELECT COUNT(*) FROM habit_categories');
    const chalCount = await client.query('SELECT COUNT(*) FROM community_challenges');
    const notifCount = await client.query('SELECT COUNT(*) FROM notifications');
    
    console.log(`   - Categorías: ${catCount.rows[0].count}`);
    console.log(`   - Retos: ${chalCount.rows[0].count}`);
    console.log(`   - Notificaciones: ${notifCount.rows[0].count}`);
    
    console.log('\n🎉 ¡Base de datos actualizada correctamente!');
    console.log('\n📌 Siguiente paso: Reinicia el servidor Next.js');
    console.log('   npm run dev');
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.detail) console.error('   Detalle:', error.detail);
  } finally {
    client.release();
    await pool.end();
  }
}

fixTables();
