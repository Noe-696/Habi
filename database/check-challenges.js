const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'habitos_db',
  user: 'postgres',
  password: 'postgres',
});

async function checkChallenges() {
  try {
    const client = await pool.connect();
    
    // Verificar estructura de community_challenges
    const columnsResult = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'community_challenges'
      ORDER BY ordinal_position
    `);
    
    console.log('📋 Estructura de community_challenges:');
    if (columnsResult.rows.length > 0) {
      columnsResult.rows.forEach(row => {
        console.log(`  - ${row.column_name}: ${row.data_type} (${row.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
      });
      
      const countResult = await client.query('SELECT COUNT(*) FROM community_challenges');
      console.log(`\nTotal: ${countResult.rows[0].count} registros`);
    } else {
      console.log('❌ La tabla NO existe');
    }
    
    client.release();
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkChallenges();
