const fs = require('fs');
const { Pool } = require('pg');

// Configuración de conexión desde .env.local
const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'habitos_db',
  user: 'postgres',
  password: 'postgres'
});

async function runMigration() {
  const client = await pool.connect();
  
  try {
    console.log('✅ Conectado a PostgreSQL');
    
    // Leer el archivo de migración limpio
    const sqlFile = fs.readFileSync('./database/migrations/003_clean.sql', 'utf8');
    
    console.log('📂 Ejecutando migración...\n');
    
    // Ejecutar el SQL
    await client.query(sqlFile);
    
    console.log('✅ Migración ejecutada exitosamente\n');
    
    // Verificar datos creados
    const categories = await client.query('SELECT COUNT(*) FROM habit_categories');
    const challenges = await client.query('SELECT COUNT(*) FROM community_challenges');
    const notifications = await client.query('SELECT COUNT(*) FROM notifications');
    
    console.log('📊 Datos creados:');
    console.log(`   - Categorías: ${categories.rows[0].count}`);
    console.log(`   - Retos: ${challenges.rows[0].count}`);
    console.log(`   - Notificaciones: ${notifications.rows[0].count}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.detail) console.error('   Detalle:', error.detail);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration();
