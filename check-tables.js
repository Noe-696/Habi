const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'habitos_db',
  user: 'postgres',
  password: 'postgres'
});

async function checkTables() {
  const client = await pool.connect();
  
  try {
    console.log('✅ Conectado a PostgreSQL\n');
    
    // Verificar qué tablas existen
    const tables = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);
    
    console.log('📋 Tablas existentes:');
    tables.rows.forEach(row => console.log(`   - ${row.table_name}`));
    
    // Verificar estructura de notifications si existe
    const notifColumns = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'notifications'
      ORDER BY ordinal_position
    `);
    
    if (notifColumns.rows.length > 0) {
      console.log('\n📊 Columnas en notifications:');
      notifColumns.rows.forEach(row => console.log(`   - ${row.column_name} (${row.data_type})`));
    }
    
    // Verificar habit_categories
    const catResult = await client.query(`
      SELECT COUNT(*) FROM information_schema.tables 
      WHERE table_name = 'habit_categories'
    `);
    console.log(`\n🔍 habit_categories existe: ${catResult.rows[0].count === '1' ? 'SÍ' : 'NO'}`);
    
    // Verificar community_challenges
    const chalResult = await client.query(`
      SELECT COUNT(*) FROM information_schema.tables 
      WHERE table_name = 'community_challenges'
    `);
    console.log(`🔍 community_challenges existe: ${chalResult.rows[0].count === '1' ? 'SÍ' : 'NO'}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

checkTables();
