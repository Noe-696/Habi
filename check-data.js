const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'habitos_db',
  user: 'postgres',
  password: 'postgres'
});

async function checkData() {
  const client = await pool.connect();
  
  try {
    console.log('✅ Conectado a PostgreSQL\n');
    
    // Contar registros
    const categories = await client.query('SELECT COUNT(*) as count FROM habit_categories');
    const challenges = await client.query('SELECT COUNT(*) as count FROM community_challenges');
    const notifications = await client.query('SELECT COUNT(*) as count FROM notifications');
    
    console.log('📊 Datos en las tablas:');
    console.log(`   - Categorías: ${categories.rows[0].count}`);
    console.log(`   - Retos comunitarios: ${challenges.rows[0].count}`);
    console.log(`   - Notificaciones: ${notifications.rows[0].count}`);
    
    // Mostrar algunas categorías
    if (parseInt(categories.rows[0].count) > 0) {
      const catData = await client.query('SELECT name, color, icon_name FROM habit_categories LIMIT 5');
      console.log('\n📁 Primeras 5 categorías:');
      catData.rows.forEach(row => console.log(`   - ${row.name} (${row.icon_name}, ${row.color})`));
    }
    
    // Mostrar algunos retos
    if (parseInt(challenges.rows[0].count) > 0) {
      const chalData = await client.query('SELECT name, target_value, current_value, is_active FROM community_challenges LIMIT 3');
      console.log('\n🏆 Primeros 3 retos:');
      chalData.rows.forEach(row => console.log(`   - ${row.name} (${row.current_value}/${row.target_value}) - Activo: ${row.is_active}`));
    }
    
    // Verificar estructura de community_challenges
    const chalColumns = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'community_challenges'
      AND column_name = 'goal_description'
    `);
    
    console.log(`\n🔍 community_challenges tiene goal_description: ${chalColumns.rows.length > 0 ? 'SÍ ✅' : 'NO ❌'}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

checkData();
