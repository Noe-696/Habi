/**
 * Script para actualizar el rol de administrador
 */

import dotenv from 'dotenv';
import { pool } from '../src/lib/db';
import { db } from '../src/lib/firebase';
import { doc, updateDoc, getDoc } from 'firebase/firestore';

dotenv.config({ path: '.env.local' });

async function updateAdminRole() {
  const email = 'admin@habitica.com';
  
  try {
    console.log('🔍 Buscando usuario en PostgreSQL...');
    
    // Verificar usuario en PostgreSQL
    const pgResult = await pool.query(
      'SELECT uid, display_name, email, role FROM users WHERE email = $1',
      [email]
    );
    
    if (pgResult.rows.length > 0) {
      const user = pgResult.rows[0];
      console.log('✓ Usuario encontrado en PostgreSQL:');
      console.log('  UID:', user.uid);
      console.log('  Nombre:', user.display_name);
      console.log('  Email:', user.email);
      console.log('  Rol actual:', user.role);
      
      if (user.role !== 'admin') {
        console.log('\n🔄 Actualizando rol a admin...');
        await pool.query(
          'UPDATE users SET role = $1 WHERE uid = $2',
          ['admin', user.uid]
        );
        console.log('✓ Rol actualizado en PostgreSQL');
      }
      
      // Actualizar en Firestore también
      console.log('\n🔍 Actualizando en Firestore...');
      const userRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(userRef);
      
      if (docSnap.exists()) {
        await updateDoc(userRef, { role: 'admin' });
        console.log('✓ Rol actualizado en Firestore');
      }
      
      console.log('\n✅ Usuario actualizado exitosamente!');
      console.log('📧 Email:', email);
      console.log('👤 Rol: admin');
      
    } else {
      console.log('❌ Usuario no encontrado en PostgreSQL');
      console.log('ℹ️  El usuario existe en Firebase Auth pero no se ha sincronizado a PostgreSQL');
      console.log('ℹ️  Inicia sesión una vez con el usuario para que se cree en PostgreSQL');
    }
    
    await pool.end();
    process.exit(0);
  } catch (error: any) {
    console.error('❌ Error:', error.message);
    await pool.end();
    process.exit(1);
  }
}

updateAdminRole();
