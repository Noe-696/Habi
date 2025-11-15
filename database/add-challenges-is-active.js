const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'habitos_db',
  user: 'postgres',
  password: 'postgres',
});

async function addIsActiveColumn() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Añadiendo columna is_active a community_challenges...\n');

    await client.query('BEGIN');

    // Añadir columna is_active
    await client.query(`
      ALTER TABLE community_challenges 
      ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true
    `);

    // Actualizar registros existentes basándose en el status
    await client.query(`
      UPDATE community_challenges 
      SET is_active = (status = 'active' OR status IS NULL)
      WHERE is_active IS NULL
    `);

    await client.query('COMMIT');

    console.log('✅ Columna is_active añadida exitosamente!');
    
    // Verificar
    const result = await client.query(`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_name = 'community_challenges'
      ORDER BY ordinal_position
    `);

    console.log('\n📋 Estructura actualizada:');
    result.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type}${row.column_default ? ' (default: ' + row.column_default + ')' : ''}`);
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('\n❌ Error:', error.message);
  } finally {
    client.release();
    await pool.end();
  }
}

addIsActiveColumn();
