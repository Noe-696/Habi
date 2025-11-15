/**
 * Script de migración manual - Autenticación con usuario
 * Migra los datos del usuario autenticado de Firebase a PostgreSQL
 * 
 * Ejecutar: npx tsx database/migrate-manual.ts
 */

import 'dotenv/config';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, getFirestore } from 'firebase/firestore';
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

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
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

// Crear interfaz para input del usuario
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

async function migrateUserData() {
  console.log('🚀 Migración Manual de Firebase a PostgreSQL\n');
  console.log('Este script migrará los datos de tu cuenta de usuario.\n');

  try {
    // Solicitar credenciales
    const email = await askQuestion('📧 Ingresa tu email de Firebase: ');
    const password = await askQuestion('🔐 Ingresa tu contraseña: ');
    
    console.log('\n🔄 Autenticando...');
    
    // Autenticar usuario
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    console.log(`✓ Autenticado como: ${user.email}`);
    console.log(`✓ UID: ${user.uid}\n`);

    // Obtener datos del usuario desde Firestore
    console.log('📥 Obteniendo datos de Firestore...');
    const userDocRef = doc(firestoreDb, 'users', user.uid);
    const userDocSnap = await getDoc(userDocRef);

    if (!userDocSnap.exists()) {
      console.log('⚠️  No se encontró documento de usuario en Firestore');
      console.log('Creando registro básico...');
      
      // Crear usuario básico
      await upsertUser({
        uid: user.uid,
        displayName: user.displayName || email.split('@')[0],
        email: user.email,
        theme: 'light',
        role: 'user',
      });

      console.log('✓ Usuario básico creado en PostgreSQL');
      
    } else {
      const userData = userDocSnap.data() as FirestoreUserDoc;
      console.log(`✓ Datos encontrados para: ${userData.displayName || user.email}\n`);

      // Migrar usuario
      console.log('💾 Migrando usuario a PostgreSQL...');
      await upsertUser({
        uid: user.uid,
        displayName: userData.displayName || user.displayName || 'Usuario',
        email: userData.email || user.email,
        theme: userData.theme || 'light',
        role: userData.role || 'user',
        gender: userData.gender,
      });

      // Actualizar XP
      if (userData.xp) {
        await db.query(
          'UPDATE users SET xp = $1 WHERE uid = $2',
          [userData.xp, user.uid]
        );
        console.log(`✓ XP actualizado: ${userData.xp}`);
      }

      // Migrar hábitos
      if (userData.habits && userData.habits.length > 0) {
        console.log(`\n📋 Migrando ${userData.habits.length} hábitos...`);
        
        let totalEntries = 0;
        userData.habits.forEach((habit: any) => {
          if (habit.entries) {
            totalEntries += habit.entries.length;
          }
        });

        await updateUserHabits(user.uid, userData.habits);
        
        console.log(`✓ ${userData.habits.length} hábitos migrados`);
        console.log(`✓ ${totalEntries} entradas migradas`);
      } else {
        console.log('\nℹ️  No se encontraron hábitos para migrar');
      }
    }

    // Verificar migración
    console.log('\n🔍 Verificando datos en PostgreSQL...');
    const userCheck = await db.query('SELECT * FROM users WHERE uid = $1', [user.uid]);
    const habitCheck = await db.query('SELECT COUNT(*) FROM habits WHERE user_id = $1', [user.uid]);
    const entryCheck = await db.query(
      'SELECT COUNT(*) FROM habit_entries he JOIN habits h ON he.habit_id = h.id WHERE h.user_id = $1',
      [user.uid]
    );

    console.log('\n' + '='.repeat(50));
    console.log('📊 RESUMEN DE MIGRACIÓN');
    console.log('='.repeat(50));
    console.log(`✓ Usuario: ${userCheck.rows[0].display_name}`);
    console.log(`✓ Email: ${userCheck.rows[0].email}`);
    console.log(`✓ XP: ${userCheck.rows[0].xp}`);
    console.log(`✓ Tema: ${userCheck.rows[0].theme}`);
    console.log(`✓ Hábitos: ${habitCheck.rows[0].count}`);
    console.log(`✓ Entradas: ${entryCheck.rows[0].count}`);
    console.log('='.repeat(50));

    console.log('\n✅ ¡Migración completada exitosamente!');
    console.log('\n💡 Tip: Ahora puedes actualizar tu aplicación para usar PostgreSQL');

  } catch (error: any) {
    console.error('\n❌ Error durante la migración:', error.message);
    
    if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
      console.log('\n⚠️  Credenciales incorrectas. Verifica tu email y contraseña.');
    } else if (error.code === 'auth/user-not-found') {
      console.log('\n⚠️  Usuario no encontrado. Verifica tu email.');
    } else if (error.code === 'auth/invalid-email') {
      console.log('\n⚠️  Email inválido. Verifica el formato.');
    }
    
    process.exit(1);
  } finally {
    rl.close();
    await db.closePool();
    console.log('\n🔒 Conexión cerrada');
    process.exit(0);
  }
}

// Ejecutar migración
migrateUserData();
