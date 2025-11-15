/**
 * Script para verificar el estado de la base de datos
 */

const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'habitos_db',
  user: 'postgres',
  password: 'postgres',
  connectionTimeoutMillis: 10000,
});

async function checkDatabase() {
  console.log('🔍 Verificando base de datos...\n');
  
  try {
    const client = await pool.connect();
    console.log('✅ Conexión exitosa a PostgreSQL\n');

    // Verificar tablas
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    
    console.log('📋 Tablas encontradas:', tablesResult.rows.length);
    tablesResult.rows.forEach(row => {
      console.log('  -', row.table_name);
    });
    console.log('');

    // Verificar estructura de la tabla users
    const columnsResult = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'users'
      ORDER BY ordinal_position
    `);
    
    if (columnsResult.rows.length > 0) {
      console.log('👤 Estructura de la tabla users:');
      columnsResult.rows.forEach(row => {
        console.log(`  - ${row.column_name}: ${row.data_type} (${row.is_nullable === 'YES' ? 'nullable' : 'not null'})`);
      });
      console.log('');

      // Contar usuarios
      const countResult = await client.query('SELECT COUNT(*) as count FROM users');
      console.log('📊 Total de usuarios:', countResult.rows[0].count);

      // Mostrar algunos usuarios
      const usersResult = await client.query('SELECT uid, display_name, email, role FROM users LIMIT 5');
      if (usersResult.rows.length > 0) {
        console.log('\n👥 Usuarios en la base de datos:');
        usersResult.rows.forEach(user => {
          console.log(`  - ${user.display_name} (${user.email}) - ${user.role}`);
        });
      }
    } else {
      console.log('❌ La tabla users NO existe');
    }

    client.release();
    console.log('\n✅ Verificación completada');
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error('Código:', error.code);
  } finally {
    await pool.end();
  }
}

checkDatabase();
