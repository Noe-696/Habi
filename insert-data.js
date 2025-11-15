const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'habitos_db',
  user: 'postgres',
  password: 'postgres'
});

async function insertData() {
  const client = await pool.connect();
  
  try {
    console.log('✅ Conectado a PostgreSQL\n');
    
    // 1. Insertar retos comunitarios con la estructura correcta
    console.log('📥 Insertando retos comunitarios...');
    const challengesInsert = await client.query(`
      INSERT INTO community_challenges (name, description, goal_description, common_goal, duration_days, start_date, end_date, status, is_active) VALUES
        (
          '🏃 Reto de Noviembre: 1000 Kilómetros',
          'Sumemos entre todos 1000 kilómetros caminando, corriendo o en bicicleta este mes',
          'Kilómetros recorridos en total por la comunidad',
          'Alcanzar 1000 km entre todos los participantes',
          30,
          CURRENT_DATE,
          CURRENT_DATE + INTERVAL '30 days',
          'active',
          true
        ),
        (
          '📚 Maratón de Lectura',
          'Leamos juntos 100 libros como comunidad antes de fin de año',
          'Libros completados por todos los participantes',
          'Leer 100 libros en total como comunidad',
          60,
          CURRENT_DATE,
          CURRENT_DATE + INTERVAL '60 days',
          'active',
          true
        ),
        (
          '💧 Hidratación Total',
          'Bebamos 10,000 litros de agua entre todos este mes',
          'Litros de agua consumidos por la comunidad',
          'Consumir 10,000 litros de agua en total',
          30,
          CURRENT_DATE - INTERVAL '15 days',
          CURRENT_DATE + INTERVAL '15 days',
          'active',
          true
        ),
        (
          '🧘 Meditación Comunitaria',
          'Acumulemos 500 horas de meditación como comunidad',
          'Horas totales de meditación de todos los usuarios',
          'Meditar 500 horas en total',
          45,
          CURRENT_DATE,
          CURRENT_DATE + INTERVAL '45 days',
          'active',
          true
        ),
        (
          '🌱 Hábitos Verdes',
          'Realicemos 1000 acciones ecológicas este mes (reciclar, plantar, etc.)',
          'Acciones ecológicas realizadas en total',
          'Completar 1000 acciones ecológicas',
          30,
          CURRENT_DATE - INTERVAL '5 days',
          CURRENT_DATE + INTERVAL '25 days',
          'active',
          true
        )
      RETURNING id, name
    `);
    console.log(`✅ Insertados ${challengesInsert.rows.length} retos comunitarios:`);
    challengesInsert.rows.forEach(row => console.log(`   - ${row.name}`));
    
    // 2. Insertar notificaciones
    console.log('\n📥 Insertando notificaciones...');
    const notifsInsert = await client.query(`
      INSERT INTO notifications (title, message, type, target_audience, recipient_count, is_massive, is_read) VALUES
        ('🎉 ¡Bienvenido a HealthyHabits!', 'Gracias por unirte a nuestra comunidad. Comienza creando tu primer hábito y participa en nuestros retos comunitarios para ganar puntos.', 'info', 'all', 0, true, false),
        ('🏆 Nuevos Retos Disponibles', 'Hemos lanzado 5 nuevos retos comunitarios. ¡Únete ahora y compite con otros usuarios para alcanzar las metas!', 'success', 'active', 0, true, false),
        ('⭐ Sistema de Insignias Activado', 'Ahora puedes ganar insignias por completar hábitos y participar en retos. Revisa tu perfil para ver tu progreso.', 'info', 'all', 0, true, false),
        ('📊 Nuevos Reportes Disponibles', 'Consulta tus estadísticas detalladas en la sección de Reportes. Descubre tu progreso y áreas de mejora.', 'info', 'active', 0, true, false)
      RETURNING id, title
    `);
    console.log(`✅ Insertadas ${notifsInsert.rows.length} notificaciones:`);
    notifsInsert.rows.forEach(row => console.log(`   - ${row.title}`));
    
    // 3. Agregar categorías faltantes
    console.log('\n📥 Agregando categorías faltantes...');
    const categoriesInsert = await client.query(`
      INSERT INTO habit_categories (name, description, icon_name, color) VALUES
        ('Ejercicio', 'Actividad física y deportes', 'Dumbbell', '#F44336'),
        ('Alimentación', 'Nutrición y dieta saludable', 'Apple', '#4CAF50'),
        ('Social', 'Relaciones y conexiones sociales', 'Users', '#00BCD4'),
        ('Mindfulness', 'Meditación y atención plena', 'Brain', '#673AB7'),
        ('Hogar', 'Tareas domésticas y organización', 'Home', '#795548')
      ON CONFLICT (name) DO NOTHING
      RETURNING id, name
    `);
    console.log(`✅ Insertadas ${categoriesInsert.rows.length} nuevas categorías:`);
    categoriesInsert.rows.forEach(row => console.log(`   - ${row.name}`));
    
    // Verificar resultado final
    console.log('\n📊 Estado final de la base de datos:');
    const catCount = await client.query('SELECT COUNT(*) FROM habit_categories');
    const chalCount = await client.query('SELECT COUNT(*) FROM community_challenges');
    const notifCount = await client.query('SELECT COUNT(*) FROM notifications WHERE is_massive = true');
    
    console.log(`   ✅ Categorías: ${catCount.rows[0].count}`);
    console.log(`   ✅ Retos comunitarios: ${chalCount.rows[0].count}`);
    console.log(`   ✅ Notificaciones masivas: ${notifCount.rows[0].count}`);
    
    console.log('\n🎉 ¡Base de datos configurada correctamente!');
    console.log('\n📌 Siguiente paso:');
    console.log('   1. Reinicia el servidor: npm run dev');
    console.log('   2. Ingresa como administrador');
    console.log('   3. Ve a Panel Admin → Metas Comunitarias ✅');
    console.log('   4. Ve a Panel Admin → Notificaciones ✅');
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.detail) console.error('   Detalle:', error.detail);
  } finally {
    client.release();
    await pool.end();
  }
}

insertData();
