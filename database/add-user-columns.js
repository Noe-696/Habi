/**
 * Migración: Añadir columnas faltantes a la tabla users
 */

const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'habitos_db',
  user: 'postgres',
  password: 'postgres',
});

async function migrate() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Iniciando migración de la tabla users...\n');

    await client.query('BEGIN');

    // Verificar y añadir columna id si no existe
    console.log('1. Añadiendo columna id...');
    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'users' AND column_name = 'id'
        ) THEN
          ALTER TABLE users ADD COLUMN id SERIAL;
        END IF;
      END $$;
    `);

    // Verificar y añadir columna photo_url si no existe
    console.log('2. Añadiendo columna photo_url...');
    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'users' AND column_name = 'photo_url'
        ) THEN
          ALTER TABLE users ADD COLUMN photo_url VARCHAR(500);
        END IF;
      END $$;
    `);

    // Verificar y añadir columna current_streak si no existe
    console.log('3. Añadiendo columna current_streak...');
    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'users' AND column_name = 'current_streak'
        ) THEN
          ALTER TABLE users ADD COLUMN current_streak INTEGER DEFAULT 0;
        END IF;
      END $$;
    `);

    // Verificar y añadir columna level si no existe
    console.log('4. Añadiendo columna level...');
    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'users' AND column_name = 'level'
        ) THEN
          ALTER TABLE users ADD COLUMN level INTEGER DEFAULT 1;
        END IF;
      END $$;
    `);

    // Verificar y añadir columna is_active si no existe
    console.log('5. Añadiendo columna is_active...');
    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'users' AND column_name = 'is_active'
        ) THEN
          ALTER TABLE users ADD COLUMN is_active BOOLEAN DEFAULT true;
        END IF;
      END $$;
    `);

    // Actualizar usuarios existentes
    console.log('6. Actualizando usuarios existentes...');
    await client.query(`
      UPDATE users 
      SET 
        current_streak = 0,
        level = 1,
        is_active = true
      WHERE current_streak IS NULL 
         OR level IS NULL 
         OR is_active IS NULL
    `);

    // Asegurar que XP no sea null
    console.log('7. Asegurando valores por defecto...');
    await client.query(`
      UPDATE users SET xp = 0 WHERE xp IS NULL
    `);

    await client.query('COMMIT');

    console.log('\n✅ Migración completada exitosamente!');
    console.log('\nColumnas añadidas:');
    console.log('  - id (SERIAL)');
    console.log('  - photo_url (VARCHAR)');
    console.log('  - current_streak (INTEGER DEFAULT 0)');
    console.log('  - level (INTEGER DEFAULT 1)');
    console.log('  - is_active (BOOLEAN DEFAULT true)');

    // Verificar estructura final
    const result = await client.query(`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_name = 'users'
      ORDER BY ordinal_position
    `);

    console.log('\n📋 Estructura final de la tabla users:');
    result.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type}${row.column_default ? ' (default: ' + row.column_default + ')' : ''}`);
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('\n❌ Error en la migración:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
