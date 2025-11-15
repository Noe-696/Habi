/**
 * Hook personalizado para usar PostgreSQL con Firebase Auth
 * Reemplaza las llamadas a Firestore con llamadas a la API de PostgreSQL
 */

'use client';

import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import type { FirestoreUser } from '@/lib/types';

export function usePostgresAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [userDoc, setUserDoc] = useState<FirestoreUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Escuchar cambios en la autenticación de Firebase
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        try {
          // Obtener datos del usuario desde PostgreSQL via API
          const token = await firebaseUser.getIdToken();
          
          const response = await fetch('/api/user', {
            headers: {
              'Authorization': `Bearer ${token}`,
              'x-user-id': firebaseUser.uid,
            },
          });

          if (response.ok) {
            const userData = await response.json();
            setUserDoc(userData);
          } else if (response.status === 404) {
            // Usuario no existe en PostgreSQL, crearlo
            await createUserInPostgres(firebaseUser);
            
            // Obtener de nuevo
            const retryResponse = await fetch('/api/user', {
              headers: {
                'Authorization': `Bearer ${token}`,
                'x-user-id': firebaseUser.uid,
              },
            });
            
            if (retryResponse.ok) {
              const userData = await retryResponse.json();
              setUserDoc(userData);
            }
          }
        } catch (error) {
          console.error('Error obteniendo datos del usuario:', error);
        }
      } else {
        setUserDoc(null);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return { user, userDoc, loading };
}

async function createUserInPostgres(firebaseUser: User) {
  try {
    const token = await firebaseUser.getIdToken();
    
    await fetch('/api/user/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'x-user-id': firebaseUser.uid,
      },
      body: JSON.stringify({
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName || 'Usuario',
        email: firebaseUser.email,
        theme: 'light',
        role: 'user',
      }),
    });
  } catch (error) {
    console.error('Error creando usuario en PostgreSQL:', error);
  }
}
