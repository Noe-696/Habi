/**
 * Script para probar la conexión a PostgreSQL
 * Ejecutar con: npx tsx database/test-connection.ts
 */

import 'dotenv/config';
import db from '../src/lib/db';

async function testConnection() {
  console.log('🔄 Probando conexión a PostgreSQL...\n');

  try {
    // Test 1: Conexión básica
    console.log('Test 1: Verificando conexión...');
    const result = await db.query('SELECT NOW() as now, version() as version');
    console.log('✓ Conexión exitosa!');
    console.log('  Hora del servidor:', result.rows[0].now);
    console.log('  Versión:', result.rows[0].version.split(',')[0]);
    console.log('');

    // Test 2: Verificar tablas
    console.log('Test 2: Verificando tablas...');
    const tablesResult = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    console.log('✓ Tablas encontradas:', tablesResult.rowCount);
    tablesResult.rows.forEach((row: any) => {
      console.log('  -', row.table_name);
    });
    console.log('');

    // Test 3: Verificar extensiones
    console.log('Test 3: Verificando extensiones...');
    const extResult = await db.query(`
      SELECT extname 
      FROM pg_extension 
      WHERE extname IN ('uuid-ossp', 'pgcrypto')
    `);
    console.log('✓ Extensiones instaladas:', extResult.rowCount);
    extResult.rows.forEach((row: any) => {
      console.log('  -', row.extname);
    });
    console.log('');

    // Test 4: Contar registros
    console.log('Test 4: Contando registros...');
    const userCount = await db.query('SELECT COUNT(*) as count FROM users');
    const habitCount = await db.query('SELECT COUNT(*) as count FROM habits');
    const entryCount = await db.query('SELECT COUNT(*) as count FROM habit_entries');
    
    console.log('✓ Registros en la base de datos:');
    console.log('  - Usuarios:', userCount.rows[0].count);
    console.log('  - Hábitos:', habitCount.rows[0].count);
    console.log('  - Entradas:', entryCount.rows[0].count);
    console.log('');

    console.log('✅ Todos los tests pasaron exitosamente!');
    
  } catch (error) {
    console.error('❌ Error en la conexión:', error);
    process.exit(1);
  } finally {
    await db.closePool();
    console.log('\n🔒 Conexión cerrada');
  }
}

testConnection();
