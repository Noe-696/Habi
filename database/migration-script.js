/**
 * Script de Node.js para exportar datos de Firestore y prepararlos para PostgreSQL
 * 
 * Uso:
 * 1. Asegúrate de tener las credenciales de Firebase configuradas
 * 2. npm install firebase-admin
 * 3. node migration-script.js
 */

const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// Inicializar Firebase Admin
// Opción 1: Usar credenciales del archivo (descarga desde Firebase Console)
// const serviceAccount = require('./path/to/serviceAccountKey.json');
// admin.initializeApp({
//   credential: admin.credential.cert(serviceAccount)
// });

// Opción 2: Usar configuración desde variables de entorno
admin.initializeApp({
  projectId: 'administracionmaestra',
  // Las credenciales se tomarán automáticamente si estás autenticado con Firebase CLI
});

const db = admin.firestore();

/**
 * Exportar todos los usuarios de Firestore
 */
async function exportUsers() {
  console.log('Exportando usuarios...');
  const usersSnapshot = await db.collection('users').get();
  const users = [];

  usersSnapshot.forEach(doc => {
    const data = doc.data();
    users.push({
      uid: doc.id,
      displayName: data.displayName || '',
      email: data.email || null,
      theme: data.theme || 'light',
      xp: data.xp || 0,
      role: data.role || 'user',
      gender: data.gender || null,
      habits: data.habits || []
    });
  });

  console.log(`✓ Exportados ${users.length} usuarios`);
  return users;
}

/**
 * Convertir datos de Firestore a formato SQL para PostgreSQL
 */
function generateSQLInserts(users) {
  let sql = '-- ============================================\n';
  sql += '-- Datos Migrados desde Firestore\n';
  sql += `-- Fecha: ${new Date().toISOString()}\n`;
  sql += '-- ============================================\n\n';

  sql += 'BEGIN;\n\n';

  // Generar INSERTs para usuarios
  sql += '-- Insertar Usuarios\n';
  users.forEach(user => {
    const displayName = user.displayName.replace(/'/g, "''");
    const email = user.email ? `'${user.email}'` : 'NULL';
    const gender = user.gender ? `'${user.gender}'` : 'NULL';

    sql += `INSERT INTO users (uid, display_name, email, theme, xp, role, gender) VALUES `;
    sql += `('${user.uid}', '${displayName}', ${email}, '${user.theme}', ${user.xp}, '${user.role}', ${gender});\n`;
  });

  sql += '\n';

  // Generar INSERTs para hábitos y entradas
  sql += '-- Insertar Hábitos y Entradas\n';
  users.forEach(user => {
    if (user.habits && user.habits.length > 0) {
      user.habits.forEach(habit => {
        const habitId = generateUUID();
        const name = habit.name.replace(/'/g, "''");
        const category = habit.category.replace(/'/g, "''");
        const description = habit.description ? habit.description.replace(/'/g, "''") : '';

        sql += `INSERT INTO habits (id, user_id, name, category, description, duration) VALUES `;
        sql += `('${habitId}', '${user.uid}', '${name}', '${category}', '${description}', ${habit.duration});\n`;

        // Insertar entradas del hábito
        if (habit.entries && habit.entries.length > 0) {
          habit.entries.forEach(entry => {
            const journal = entry.journal ? `'${entry.journal.replace(/'/g, "''")}'` : 'NULL';
            const isExtra = entry.isExtra || false;

            sql += `INSERT INTO habit_entries (habit_id, entry_date, completed, journal, is_extra) VALUES `;
            sql += `('${habitId}', '${entry.date}', ${entry.completed}, ${journal}, ${isExtra});\n`;
          });
        }
      });
    }
  });

  sql += '\nCOMMIT;\n';
  return sql;
}

/**
 * Generar UUID simple para PostgreSQL
 */
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Exportar a JSON para respaldo
 */
function saveToJSON(data, filename) {
  const filePath = path.join(__dirname, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  console.log(`✓ Datos guardados en: ${filePath}`);
}

/**
 * Exportar a SQL
 */
function saveToSQL(sql, filename) {
  const filePath = path.join(__dirname, filename);
  fs.writeFileSync(filePath, sql, 'utf8');
  console.log(`✓ Script SQL guardado en: ${filePath}`);
}

/**
 * Función principal
 */
async function main() {
  try {
    console.log('🚀 Iniciando exportación de datos de Firestore...\n');

    // Exportar usuarios
    const users = await exportUsers();

    // Guardar JSON de respaldo
    saveToJSON(users, 'firestore-export.json');

    // Generar SQL
    const sql = generateSQLInserts(users);
    saveToSQL(sql, 'migrated-data.sql');

    console.log('\n✅ Exportación completada exitosamente!');
    console.log('\nPasos siguientes:');
    console.log('1. Revisa el archivo migrated-data.sql');
    console.log('2. Crea la base de datos PostgreSQL usando schema.sql');
    console.log('3. Ejecuta migrated-data.sql para importar los datos');
    console.log('4. Verifica la migración con las queries de validación');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error durante la exportación:', error);
    process.exit(1);
  }
}

// Ejecutar script
main();
