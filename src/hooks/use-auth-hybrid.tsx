/**
 * Hook de autenticación híbrido
 * - Firebase Auth para autenticación
 * - PostgreSQL para datos de usuario
 * 
 * Para activar PostgreSQL, establece USE_POSTGRES=true en .env.local
 */

'use client';

import { auth, db } from '@/lib/firebase';
import type { FirestoreUser } from '@/lib/types';
import {
    signOut as firebaseSignOut,
    onAuthStateChanged,
    User,
} from 'firebase/auth';
import { doc, DocumentData, DocumentSnapshot, onSnapshot } from 'firebase/firestore';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
  setTheme: (theme: 'light' | 'blue' | 'pink') => void;
  userDoc: DocumentSnapshot<DocumentData> | null;
  userData: FirestoreUser | null; // Datos parseados del usuario
  refreshUserData: () => Promise<void>; // Función para refrescar datos
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signOut: async () => {},
  setTheme: () => {},
  userDoc: null,
  userData: null,
  refreshUserData: async () => {},
});

// Determinar si usar PostgreSQL desde variable de entorno
const USE_POSTGRES = process.env.NEXT_PUBLIC_USE_POSTGRES === 'true';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userDoc, setUserDoc] = useState<DocumentSnapshot<DocumentData> | null>(null);
  const [userData, setUserData] = useState<FirestoreUser | null>(null);
  const [loading, setLoading] = useState(true);
  
  const setTheme = (theme: 'light' | 'blue' | 'pink') => {
    if (typeof window !== "undefined") {
      document.documentElement.setAttribute('data-theme', theme);
    }
  };

  // Función para obtener datos de PostgreSQL
  const fetchUserDataFromPostgres = async (firebaseUser: User, retryCount = 0): Promise<FirestoreUser | null> => {
    console.log(`📡 Fetching user data from PostgreSQL (attempt ${retryCount + 1})...`);
    
    try {
      const token = await firebaseUser.getIdToken();
      
      // Timeout de 15 segundos para dar tiempo a la conexión
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);
      
      const response = await fetch('/api/user', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'x-user-id': firebaseUser.uid,
        },
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);

      if (response.ok) {
        const data: FirestoreUser = await response.json();
        console.log('✅ User data loaded from PostgreSQL:', data.displayName);
        setUserData(data);
        setTheme(data.theme || 'light');
        return data;
      } else if (response.status === 404 && retryCount < 1) {
        // Usuario no existe, crearlo
        console.log('⚠️ Usuario no existe en PostgreSQL, creando...');
        const created = await createUserInPostgres(firebaseUser);
        if (created) {
          // Reintentar solo una vez
          return await fetchUserDataFromPostgres(firebaseUser, retryCount + 1);
        }
      }
      
      console.error('❌ Error al cargar datos de PostgreSQL:', response.status, response.statusText);
      // Si falla, crear datos básicos localmente
      console.log('⚠️ Creando datos básicos localmente (fallback)...');
      const basicData: FirestoreUser = {
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName || 'Usuario',
        email: firebaseUser.email,
        theme: 'light',
        xp: 0,
        habits: [],
        role: 'user',
      };
      setUserData(basicData);
      setTheme('light');
      return basicData;
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.error('⏱️ Timeout obteniendo datos de PostgreSQL');
        console.log('💡 Intentando usar Firestore como fallback...');
      } else {
        console.error('❌ Error obteniendo datos de PostgreSQL:', error.message);
        console.log('💡 Intentando usar Firestore como fallback...');
      }
      
      // Intentar usar Firestore como fallback
      try {
        const firestoreDoc = await new Promise<DocumentSnapshot<DocumentData>>((resolve, reject) => {
          const unsubscribe = onSnapshot(
            doc(db, 'users', firebaseUser.uid),
            (doc) => {
              unsubscribe();
              resolve(doc);
            },
            (error) => {
              unsubscribe();
              reject(error);
            }
          );
        });

        if (firestoreDoc.exists()) {
          const firestoreData = firestoreDoc.data() as FirestoreUser;
          console.log('✅ Datos cargados desde Firestore (fallback)');
          setUserData(firestoreData);
          setTheme(firestoreData.theme || 'light');
          return firestoreData;
        }
      } catch (firestoreError) {
        console.error('❌ Error al cargar desde Firestore:', firestoreError);
      }
      
      // Crear datos básicos como último recurso
      console.log('⚠️ Usando datos básicos locales...');
      const basicData: FirestoreUser = {
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName || 'Usuario',
        email: firebaseUser.email,
        theme: 'light',
        xp: 0,
        habits: [],
        role: 'user',
      };
      setUserData(basicData);
      return basicData;
    }
  };

  // Función para crear usuario en PostgreSQL
  const createUserInPostgres = async (firebaseUser: User): Promise<boolean> => {
    try {
      const token = await firebaseUser.getIdToken();
      
      const response = await fetch('/api/user/create', {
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
      
      if (response.ok) {
        console.log('✓ Usuario creado en PostgreSQL');
        return true;
      }
      
      console.error('Error creando usuario:', response.status);
      return false;
    } catch (error) {
      console.error('Error creando usuario en PostgreSQL:', error);
      return false;
    }
  };

  // Función para refrescar datos del usuario
  const refreshUserData = async () => {
    if (!user) return;
    
    if (USE_POSTGRES) {
      await fetchUserDataFromPostgres(user);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log('🔐 Auth state changed:', firebaseUser ? firebaseUser.email : 'No user');
      
      if (firebaseUser) {
        setUser(firebaseUser);

        if (USE_POSTGRES) {
          // Usar PostgreSQL
          console.log('🐘 Usando PostgreSQL para datos de usuario');
          
          // Cargar datos en paralelo sin bloquear
          fetchUserDataFromPostgres(firebaseUser)
            .catch(err => console.error('Error loading user data:', err))
            .finally(() => {
              console.log('✓ Carga completada, setting loading to false');
              setLoading(false);
            });
        } else {
          // Usar Firestore (modo legacy)
          console.log('🔥 Usando Firestore para datos de usuario');
          const userRef = doc(db, 'users', firebaseUser.uid);
          
          const unsubDoc = onSnapshot(userRef, (docSnap) => {
            if (docSnap.exists()) {
              const data = docSnap.data() as FirestoreUser;
              setUserDoc(docSnap);
              setUserData(data);
              setTheme(data.theme || 'light');
            } else {
              // Usuario no existe en Firestore, crear datos básicos
              const basicData: FirestoreUser = {
                uid: firebaseUser.uid,
                displayName: firebaseUser.displayName || 'Usuario',
                email: firebaseUser.email,
                theme: 'light',
                xp: 0,
                habits: [],
                role: 'user',
              };
              setUserData(basicData);
            }
            setLoading(false);
          }, (error) => {
            console.error("Error listening to user document:", error);
            // Crear datos básicos como fallback
            const basicData: FirestoreUser = {
              uid: firebaseUser.uid,
              displayName: firebaseUser.displayName || 'Usuario',
              email: firebaseUser.email,
              theme: 'light',
              xp: 0,
              habits: [],
              role: 'user',
            };
            setUserData(basicData);
            setLoading(false);
          });

          return () => unsubDoc();
        }
      } else {
        console.log('❌ No user, clearing state');
        setUser(null);
        setUserDoc(null);
        setUserData(null);
        setTheme('light');
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      userDoc, 
      userData,
      loading, 
      signOut, 
      setTheme,
      refreshUserData,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
