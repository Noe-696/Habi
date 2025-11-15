/**
 * Script para migrar TODOS los usuarios (requiere reglas de Firestore abiertas temporalmente)
 * 
 * IMPORTANTE: Antes de ejecutar, actualiza las reglas de Firestore temporalmente:
 * 
 * rules_version = '2';
 * service cloud.firestore {
 *   match /databases/{database}/documents {
 *     match /{document=**} {
 *       allow read: if true;  // ⚠️ TEMPORAL - Solo para migración
 *     }
 *   }
 * }
 * 
 * Después de la migración, RESTAURA las reglas originales.
 * 
 * Ejecutar: npx tsx database/migrate-all-users.ts
 */

import 'dotenv/config';
import { initializeApp } from 'firebase/app';
import { collection, getDocs, getFirestore } from 'firebase/firestore';
import * as readline from 'readline';
import db from '../src/lib/db';
import { updateUserHabits } from '../src/lib/repositories/habit.repository';
import { upsertUser } from '../src/lib/repositories/user.repository';

const firebaseConfig = {
  apiKey: "AIzaSyA-7273k99dvhkPIRMwLfbHWasJ6TThL3I",
  authDomain: "administracionmaestra.firebaseapp.com",
  projectId: "administracionmaestra",
  storageBucket: "administracionmaestra.firebasestorage.app",
  messagingSenderId: "836762043895",
  appId: "1:836762043895:web:aea541e46de9bc17b69af2",
  measurementId: "G-VZ6QK0FHFS"
};

const app = initializeApp(firebaseConfig);
const firestoreDb = getFirestore(app);

interface FirestoreUserDoc {
  displayName: string;
  email: string | null;
  theme: 'light' | 'blue' | 'pink';
  xp: number;
  role: 'user' | 'admin';
  gender?: string;
  habits?: any[];
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askQuestion(question: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
}

async function migrateAllUsers() {
  console.log('🚀 Migración Completa de Firebase a PostgreSQL\n');
  console.log('⚠️  ADVERTENCIA: Este script intentará migrar TODOS los usuarios.\n');
  
  console.log('📋 Requisitos:');
  console.log('1. Las reglas de Firestore deben permitir lectura pública (temporal)');
  console.log('2. O debes usar Firebase Admin SDK (migrate-admin.ts)\n');

  const confirm = await askQuestion('¿Continuar con la migración? (sí/no): ');
  
  if (confirm.toLowerCase() !== 'sí' && confirm.toLowerCase() !== 'si' && confirm.toLowerCase() !== 's') {
    console.log('\n❌ Migración cancelada');
    rl.close();
    process.exit(0);
  }

  try {
    let totalUsers = 0;
    let totalHabits = 0;
    let totalEntries = 0;
    let errors = 0;

    console.log('\n📥 Obteniendo usuarios de Firestore...');
    const usersSnapshot = await getDocs(collection(firestoreDb, 'users'));
    console.log(`✓ Encontrados ${usersSnapshot.size} usuarios\n`);

    // Migrar cada usuario
    for (const docSnap of usersSnapshot.docs) {
      const userData = docSnap.data() as FirestoreUserDoc;
      const uid = docSnap.id;
      
      try {
        console.log(`📝 Migrando: ${userData.displayName || uid}`);

        // Migrar usuario
        await upsertUser({
          uid: uid,
          displayName: userData.displayName || 'Usuario',
          email: userData.email || null,
          theme: userData.theme || 'light',
          role: userData.role || 'user',
          gender: userData.gender,
        });

        // Actualizar XP
        if (userData.xp) {
          await db.query('UPDATE users SET xp = $1 WHERE uid = $2', [userData.xp, uid]);
        }

        totalUsers++;

        // Migrar hábitos
        if (userData.habits && userData.habits.length > 0) {
          await updateUserHabits(uid, userData.habits);
          totalHabits += userData.habits.length;
          
          userData.habits.forEach((habit: any) => {
            if (habit.entries) {
              totalEntries += habit.entries.length;
            }
          });
        }

        console.log(`  ✓ Migrado (${userData.habits?.length || 0} hábitos)`);

      } catch (error: any) {
        console.error(`  ❌ Error: ${error.message}`);
        errors++;
      }
    }

    // Resumen
    console.log('\n' + '='.repeat(50));
    console.log('📊 RESUMEN DE MIGRACIÓN');
    console.log('='.repeat(50));
    console.log(`✓ Usuarios migrados: ${totalUsers}`);
    console.log(`✓ Hábitos migrados: ${totalHabits}`);
    console.log(`✓ Entradas migradas: ${totalEntries}`);
    if (errors > 0) {
      console.log(`⚠️  Errores: ${errors}`);
    }
    console.log('='.repeat(50));

    // Verificar
    const userCount = await db.query('SELECT COUNT(*) FROM users');
    const habitCount = await db.query('SELECT COUNT(*) FROM habits');
    const entryCount = await db.query('SELECT COUNT(*) FROM habit_entries');

    console.log('\n🔍 Verificación en PostgreSQL:');
    console.log(`  Usuarios: ${userCount.rows[0].count}`);
    console.log(`  Hábitos: ${habitCount.rows[0].count}`);
    console.log(`  Entradas: ${entryCount.rows[0].count}`);

    console.log('\n✅ ¡Migración completada!');

  } catch (error: any) {
    console.error('\n❌ Error:', error.message);
    
    if (error.code === 'permission-denied') {
      console.log('\n⚠️  Error de permisos. Opciones:');
      console.log('1. Actualiza las reglas de Firestore (ver comentarios del archivo)');
      console.log('2. Usa migrate-admin.ts con Firebase Admin SDK');
      console.log('3. Usa migrate-manual.ts para migrar solo tu usuario');
    }
    
    process.exit(1);
  } finally {
    rl.close();
    await db.closePool();
    console.log('\n🔒 Conexión cerrada');
    process.exit(0);
  }
}

migrateAllUsers();
