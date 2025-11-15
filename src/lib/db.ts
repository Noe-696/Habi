/**
 * PostgreSQL Database Connection
 * Cliente para conectar con la base de datos PostgreSQL
 */

import { Pool, PoolClient, QueryResult } from 'pg';

// Configuración del pool de conexiones
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'habitos_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: parseInt(process.env.DB_POOL_MAX || '20'),
  min: parseInt(process.env.DB_POOL_MIN || '5'),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000, // 10 segundos para dar tiempo a conectar
  statement_timeout: 30000, // 30 segundos para queries
  query_timeout: 30000,
});

// Event listeners para debugging
pool.on('connect', () => {
  console.log('✓ Nueva conexión establecida con PostgreSQL');
});

pool.on('error', (err) => {
  console.error('❌ Error inesperado en el cliente PostgreSQL:', err.message);
  // No terminar el proceso, solo loggear el error
});

/**
 * Ejecutar una query simple
 */
export async function query(text: string, params?: any[]): Promise<QueryResult> {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Query ejecutada:', { text, duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('Error ejecutando query:', error);
    throw error;
  }
}

/**
 * Obtener un cliente del pool para transacciones
 */
export async function getClient(): Promise<PoolClient> {
  const client = await pool.connect();
  return client;
}

/**
 * Ejecutar múltiples queries en una transacción
 */
export async function transaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Cerrar el pool de conexiones (útil para testing)
 */
export async function closePool(): Promise<void> {
  await pool.end();
}

// Export del pool para casos avanzados
export { pool };

export default {
  query,
  getClient,
  transaction,
  closePool,
  pool,
};
