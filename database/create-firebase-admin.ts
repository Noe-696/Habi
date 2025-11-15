/**
 * Script para crear usuario administrador en Firebase Auth
 */

import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../src/lib/firebase';
import { doc, setDoc } from 'firebase/firestore';

async function createAdminUser() {
  const email = 'admin@habitica.com';
  const password = 'Admin123!';
  
  try {
    console.log('🔐 Creando usuario en Firebase Auth...');
    
    // Crear usuario en Firebase Auth
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    console.log('✓ Usuario creado en Firebase Auth:', user.uid);
    
    // Crear documento en Firestore
    const userRef = doc(db, 'users', user.uid);
    await setDoc(userRef, {
      uid: user.uid,
      displayName: 'Administrador',
      email: email,
      theme: 'light',
      xp: 100,
      habits: [],
      role: 'admin',
    });
    
    console.log('✓ Usuario creado en Firestore');
    
    // Si está en modo PostgreSQL, crear también allí
    if (process.env.NEXT_PUBLIC_USE_POSTGRES === 'true') {
      console.log('🐘 Creando usuario en PostgreSQL...');
      
      const token = await user.getIdToken();
      const response = await fetch('http://localhost:9002/api/user/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'x-user-id': user.uid,
        },
        body: JSON.stringify({
          uid: user.uid,
          displayName: 'Administrador',
          email: email,
          theme: 'light',
          role: 'admin',
        }),
      });
      
      if (response.ok) {
        console.log('✓ Usuario creado en PostgreSQL');
      } else {
        console.log('⚠️ Error creando en PostgreSQL:', response.status);
      }
    }
    
    console.log('\n✅ ¡Usuario administrador creado exitosamente!');
    console.log('📧 Email:', email);
    console.log('🔑 Contraseña:', password);
    console.log('👤 UID:', user.uid);
    
    process.exit(0);
  } catch (error: any) {
    if (error.code === 'auth/email-already-in-use') {
      console.log('⚠️ El usuario ya existe en Firebase Auth');
      console.log('Puedes iniciar sesión con:');
      console.log('📧 Email:', email);
      console.log('🔑 Contraseña:', password);
    } else {
      console.error('❌ Error:', error.message);
    }
    process.exit(1);
  }
}

createAdminUser();
