const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'habitos_db',
  user: 'postgres',
  password: 'postgres'
});

async function showStructure() {
  const client = await pool.connect();
  
  try {
    console.log('📋 Estructura de community_challenges:\n');
    
    const columns = await client.query(`
      SELECT column_name, data_type, character_maximum_length, is_nullable, column_default
      FROM information_schema.columns 
      WHERE table_name = 'community_challenges'
      ORDER BY ordinal_position
    `);
    
    columns.rows.forEach(row => {
      console.log(`${row.column_name}`);
      console.log(`   Tipo: ${row.data_type}${row.character_maximum_length ? `(${row.character_maximum_length})` : ''}`);
      console.log(`   Nulo: ${row.is_nullable}`);
      console.log(`   Default: ${row.column_default || 'ninguno'}\n`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

showStructure();
