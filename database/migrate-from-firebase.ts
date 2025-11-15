/**
 * Script para migrar datos de Firebase a PostgreSQL
 * Ejecutar con: npx tsx database/migrate-from-firebase.ts
 */

import 'dotenv/config';
import { getApps, initializeApp } from 'firebase/app';
import { collection, getDocs, getFirestore } from 'firebase/firestore';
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

// Inicializar Firebase
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const firestoreDb = getFirestore(app);

interface FirestoreUserDoc {
  uid: string;
  displayName: string;
  email: string | null;
  theme: 'light' | 'blue' | 'pink';
  xp: number;
  role: 'user' | 'admin';
  gender?: string;
  habits?: any[];
}

async function migrateData() {
  console.log('🚀 Iniciando migración de Firebase a PostgreSQL...\n');

  try {
    let totalUsers = 0;
    let totalHabits = 0;
    let totalEntries = 0;
    let errors = 0;

    // Obtener todos los usuarios de Firestore
    console.log('📥 Obteniendo usuarios de Firestore...');
    const usersSnapshot = await getDocs(collection(firestoreDb, 'users'));
    console.log(`✓ Encontrados ${usersSnapshot.size} usuarios\n`);

    // Migrar cada usuario
    for (const doc of usersSnapshot.docs) {
      const userData = doc.data() as FirestoreUserDoc;
      
      try {
        console.log(`📝 Migrando usuario: ${userData.displayName} (${doc.id})`);

        // 1. Insertar/actualizar usuario en PostgreSQL
        await upsertUser({
          uid: doc.id,
          displayName: userData.displayName || 'Usuario',
          email: userData.email || null,
          theme: userData.theme || 'light',
          role: userData.role || 'user',
          gender: userData.gender,
        });

        // 2. Actualizar XP manualmente (el trigger lo actualizará después)
        if (userData.xp) {
          await db.query(
            'UPDATE users SET xp = $1 WHERE uid = $2',
            [userData.xp, doc.id]
          );
        }

        totalUsers++;

        // 3. Migrar hábitos si existen
        if (userData.habits && userData.habits.length > 0) {
          console.log(`  📋 Migrando ${userData.habits.length} hábitos...`);
          
          await updateUserHabits(doc.id, userData.habits);
          
          totalHabits += userData.habits.length;
          
          // Contar entradas
          userData.habits.forEach((habit: any) => {
            if (habit.entries) {
              totalEntries += habit.entries.length;
            }
          });

          console.log(`  ✓ Hábitos migrados`);
        }

        console.log(`✓ Usuario migrado exitosamente\n`);

      } catch (error) {
        console.error(`❌ Error migrando usuario ${userData.displayName}:`, error);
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
      console.log(`⚠️  Errores encontrados: ${errors}`);
    }
    console.log('='.repeat(50));

    // Verificar datos migrados
    console.log('\n🔍 Verificando datos en PostgreSQL...');
    const userCount = await db.query('SELECT COUNT(*) FROM users');
    const habitCount = await db.query('SELECT COUNT(*) FROM habits');
    const entryCount = await db.query('SELECT COUNT(*) FROM habit_entries');

    console.log(`✓ Usuarios en PostgreSQL: ${userCount.rows[0].count}`);
    console.log(`✓ Hábitos en PostgreSQL: ${habitCount.rows[0].count}`);
    console.log(`✓ Entradas en PostgreSQL: ${entryCount.rows[0].count}`);

    if (errors === 0) {
      console.log('\n✅ ¡Migración completada exitosamente!');
    } else {
      console.log('\n⚠️  Migración completada con algunos errores');
    }

  } catch (error) {
    console.error('\n❌ Error durante la migración:', error);
    process.exit(1);
  } finally {
    await db.closePool();
    console.log('\n🔒 Conexión cerrada');
  }
}

// Ejecutar migración
migrateData();
