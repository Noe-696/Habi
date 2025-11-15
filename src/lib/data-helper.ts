/**
 * Helper para operaciones de datos
 * Detecta automáticamente si usar Firestore o PostgreSQL
 */

import { doc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { FirestoreHabit } from './types';

const USE_POSTGRES = process.env.NEXT_PUBLIC_USE_POSTGRES === 'true';

export interface SaveDataOptions {
  userId: string;
  habits: FirestoreHabit[];
  xpGained?: number;
  currentXp?: number;
}

export interface SaveEntryOptions {
  userId: string;
  habitId: string;
  entry: {
    date: string;
    completed: boolean;
    journal?: string;
    isExtra?: boolean;
  };
}

/**
 * Guardar hábitos del usuario
 */
export async function saveUserHabits(options: SaveDataOptions) {
  const { userId, habits, xpGained = 0, currentXp = 0 } = options;

  if (USE_POSTGRES) {
    // Usar PostgreSQL API
    try {
      // Obtener token de Firebase Auth
      const auth = await import('firebase/auth');
      const currentUser = auth.getAuth().currentUser;
      
      if (!currentUser) {
        throw new Error('Usuario no autenticado');
      }

      const token = await currentUser.getIdToken();

      const response = await fetch('/api/user/habits', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'x-user-id': userId,
        },
        body: JSON.stringify({ habits }),
      });

      if (!response.ok) {
        throw new Error(`Error guardando en PostgreSQL: ${response.statusText}`);
      }

      // Si hay XP ganado, actualizar también
      if (xpGained > 0) {
        await updateUserXP(userId, currentXp + xpGained);
      }

      return await response.json();
    } catch (error) {
      console.error('Error en PostgreSQL, intentando Firestore:', error);
      // Fallback a Firestore
      return saveToFirestore(options);
    }
  } else {
    // Usar Firestore
    return saveToFirestore(options);
  }
}

/**
 * Guardar en Firestore (fallback o modo legacy)
 */
async function saveToFirestore(options: SaveDataOptions) {
  const { userId, habits, xpGained = 0, currentXp = 0 } = options;
  const userRef = doc(db, 'users', userId);

  const dataToSave = { habits };

  if (xpGained > 0) {
    await updateDoc(userRef, {
      ...dataToSave,
      xp: currentXp + xpGained,
    });
  } else {
    await setDoc(userRef, dataToSave, { merge: true });
  }
}

/**
 * Actualizar XP del usuario
 */
async function updateUserXP(userId: string, newXp: number) {
  if (USE_POSTGRES) {
    try {
      const auth = await import('firebase/auth');
      const currentUser = auth.getAuth().currentUser;
      
      if (!currentUser) return;

      const token = await currentUser.getIdToken();

      await fetch('/api/user/xp', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'x-user-id': userId,
        },
        body: JSON.stringify({ xp: newXp }),
      });
    } catch (error) {
      console.error('Error actualizando XP:', error);
    }
  } else {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, { xp: newXp });
  }
}

/**
 * Guardar una entrada de hábito individual
 */
export async function saveHabitEntry(options: SaveEntryOptions) {
  const { userId, habitId, entry } = options;

  if (USE_POSTGRES) {
    try {
      const auth = await import('firebase/auth');
      const currentUser = auth.getAuth().currentUser;
      
      if (!currentUser) {
        throw new Error('Usuario no autenticado');
      }

      const token = await currentUser.getIdToken();

      const response = await fetch(`/api/habits/${habitId}/entries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'x-user-id': userId,
        },
        body: JSON.stringify(entry),
      });

      if (!response.ok) {
        throw new Error(`Error guardando entrada: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error guardando entrada en PostgreSQL:', error);
      throw error;
    }
  } else {
    // Para Firestore, necesitarías implementar la lógica
    throw new Error('Firestore entry save not implemented in this helper');
  }
}
