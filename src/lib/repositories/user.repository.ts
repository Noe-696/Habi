/**
 * User Repository - Operaciones de base de datos para usuarios
 */

import type { QueryResult } from 'pg';
import { query } from '../db';
import type { FirestoreHabit, FirestoreUser } from '../types';

export interface UserRow {
  id: number;
  uid: string;
  display_name: string;
  email: string | null;
  photo_url?: string | null;
  theme: 'light' | 'blue' | 'pink';
  xp: number;
  level: number;
  current_streak: number;
  role: 'user' | 'admin';
  is_active: boolean;
  gender?: string;
  created_at: Date;
  updated_at: Date;
  birth_date?: Date | null;
  city?: string | null;
  occupation?: string | null;
  terms_accepted: boolean;
}

/**
 * Crear o actualizar un usuario
 */
export async function upsertUser(user: {
  uid: string;
  displayName: string;
  email: string | null;
  theme?: 'light' | 'blue' | 'pink';
  role?: 'user' | 'admin';
  gender?: string;
}): Promise<UserRow> {
  const sql = `
    INSERT INTO users (uid, display_name, email, theme, role, gender)
    VALUES ($1, $2, $3, $4, $5, $6)
    ON CONFLICT (uid) 
    DO UPDATE SET
      display_name = EXCLUDED.display_name,
      email = EXCLUDED.email,
      theme = EXCLUDED.theme,
      gender = EXCLUDED.gender,
      updated_at = CURRENT_TIMESTAMP
    RETURNING *
  `;

  const values = [
    user.uid,
    user.displayName,
    user.email,
    user.theme || 'light',
    user.role || 'user',
    user.gender,
  ];

  const result: QueryResult<UserRow> = await query(sql, values);
  return result.rows[0];
}

/**
 * Obtener usuario por UID
 */
export async function getUserByUid(uid: string): Promise<UserRow | null> {
  const sql = 'SELECT * FROM users WHERE uid = $1';
  const result: QueryResult<UserRow> = await query(sql, [uid]);
  return result.rows[0] || null;
}

/**
 * Obtener usuario con sus hábitos y entradas
 */
export async function getUserWithHabits(uid: string): Promise<FirestoreUser | null> {
  try {
    const userResult = await getUserByUid(uid);
    if (!userResult) return null;

    // Obtener hábitos del usuario con sus entradas
    const habitsQuery = `
      SELECT 
        h.*,
        COALESCE(
          json_agg(
            json_build_object(
              'date', he.entry_date,
              'completed', he.completed,
              'journal', he.journal,
              'isExtra', he.is_extra
            ) ORDER BY he.entry_date
          ) FILTER (WHERE he.id IS NOT NULL),
          '[]'
        ) as entries
      FROM habits h
      LEFT JOIN habit_entries he ON h.id = he.habit_id
      WHERE h.user_id = $1
      GROUP BY h.id
      ORDER BY h.created_at DESC
    `;

    const habitsResult = await query(habitsQuery, [uid]);

    const habits: FirestoreHabit[] = habitsResult.rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      description: row.description,
      duration: row.duration,
      entries: row.entries || [],
    }));

    return {
      uid: userResult.uid,
      displayName: userResult.display_name,
      email: userResult.email,
      photoURL: userResult.photo_url || undefined,
      theme: userResult.theme,
      xp: userResult.xp,
      level: userResult.level,
      currentStreak: userResult.current_streak,
      role: userResult.role,
      isActive: userResult.is_active,
      gender: userResult.gender,
      birthDate: userResult.birth_date ? userResult.birth_date.toISOString() : undefined,
      city: userResult.city || undefined,
      occupation: userResult.occupation || undefined,
      termsAccepted: userResult.terms_accepted,
      habits,
    };
  } catch (error: any) {
    console.error('❌ Error en getUserWithHabits:', error.message);
    throw error; // Propagar el error para que lo maneje la API
  }
}

/**
 * Actualizar XP del usuario
 */
export async function updateUserXP(uid: string, xp: number): Promise<void> {
  const sql = 'UPDATE users SET xp = $1, updated_at = CURRENT_TIMESTAMP WHERE uid = $2';
  await query(sql, [xp, uid]);
}

/**
 * Actualizar tema del usuario
 */
export async function updateUserTheme(
  uid: string,
  theme: 'light' | 'blue' | 'pink'
): Promise<void> {
  const sql = 'UPDATE users SET theme = $1, updated_at = CURRENT_TIMESTAMP WHERE uid = $2';
  await query(sql, [theme, uid]);
}

/**
 * Eliminar usuario y todos sus datos relacionados (CASCADE)
 */
export async function deleteUser(uid: string): Promise<void> {
  const sql = 'DELETE FROM users WHERE uid = $1';
  await query(sql, [uid]);
}

/**
 * Obtener estadísticas del usuario
 */
export async function getUserStatistics(uid: string) {
  const sql = `
    SELECT 
      u.uid,
      u.display_name,
      u.xp,
      COUNT(DISTINCT h.id) as total_habits,
      COUNT(DISTINCT he.id) as total_entries,
      COUNT(DISTINCT CASE WHEN he.completed THEN he.id END) as completed_entries,
      ROUND(
        (COUNT(DISTINCT CASE WHEN he.completed THEN he.id END)::NUMERIC / 
        NULLIF(COUNT(DISTINCT he.id), 0)) * 100, 
        2
      ) as completion_percentage
    FROM users u
    LEFT JOIN habits h ON u.uid = h.user_id
    LEFT JOIN habit_entries he ON h.id = he.habit_id
    WHERE u.uid = $1
    GROUP BY u.uid, u.display_name, u.xp
  `;

  const result = await query(sql, [uid]);
  return result.rows[0] || null;
}
