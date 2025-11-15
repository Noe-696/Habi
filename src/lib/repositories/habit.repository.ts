/**
 * Habit Repository - Operaciones de base de datos para hábitos
 */

import type { PoolClient, QueryResult } from 'pg';
import { query, transaction } from '../db';
import type { FirestoreHabit, HabitEntry } from '../types';

export interface HabitRow {
  id: string;
  user_id: string;
  name: string;
  category: string;
  description: string;
  icon_name?: string;
  duration: number;
  created_at: Date;
  updated_at: Date;
}

export interface HabitEntryRow {
  id: string;
  habit_id: string;
  entry_date: string;
  completed: boolean;
  journal?: string;
  is_extra: boolean;
  created_at: Date;
  updated_at: Date;
}

/**
 * Crear un nuevo hábito
 */
export async function createHabit(
  userId: string,
  habit: {
    name: string;
    category: string;
    description: string;
    duration: number;
    iconName?: string;
  }
): Promise<HabitRow> {
  const sql = `
    INSERT INTO habits (user_id, name, category, description, icon_name, duration)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
  `;

  const values = [
    userId,
    habit.name,
    habit.category,
    habit.description,
    habit.iconName,
    habit.duration,
  ];

  const result: QueryResult<HabitRow> = await query(sql, values);
  return result.rows[0];
}

/**
 * Obtener un hábito por ID con sus entradas
 */
export async function getHabitById(habitId: string): Promise<FirestoreHabit | null> {
  const habitSql = 'SELECT * FROM habits WHERE id = $1';
  const habitResult: QueryResult<HabitRow> = await query(habitSql, [habitId]);

  if (habitResult.rows.length === 0) return null;

  const habit = habitResult.rows[0];

  // Obtener entradas del hábito
  const entriesSql = `
    SELECT entry_date as date, completed, journal, is_extra as "isExtra"
    FROM habit_entries
    WHERE habit_id = $1
    ORDER BY entry_date ASC
  `;

  const entriesResult: QueryResult<HabitEntry> = await query(entriesSql, [habitId]);

  return {
    id: habit.id,
    name: habit.name,
    category: habit.category,
    description: habit.description,
    duration: habit.duration,
    entries: entriesResult.rows,
  };
}

/**
 * Obtener todos los hábitos de un usuario
 */
export async function getUserHabits(userId: string): Promise<FirestoreHabit[]> {
  const sql = `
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

  const result = await query(sql, [userId]);

  return result.rows.map((row: any) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    duration: row.duration,
    entries: row.entries || [],
  }));
}

/**
 * Actualizar un hábito
 */
export async function updateHabit(
  habitId: string,
  updates: Partial<{
    name: string;
    category: string;
    description: string;
    duration: number;
  }>
): Promise<HabitRow> {
  const fields = [];
  const values = [];
  let paramCount = 1;

  if (updates.name) {
    fields.push(`name = $${paramCount++}`);
    values.push(updates.name);
  }
  if (updates.category) {
    fields.push(`category = $${paramCount++}`);
    values.push(updates.category);
  }
  if (updates.description !== undefined) {
    fields.push(`description = $${paramCount++}`);
    values.push(updates.description);
  }
  if (updates.duration) {
    fields.push(`duration = $${paramCount++}`);
    values.push(updates.duration);
  }

  fields.push('updated_at = CURRENT_TIMESTAMP');
  values.push(habitId);

  const sql = `
    UPDATE habits
    SET ${fields.join(', ')}
    WHERE id = $${paramCount}
    RETURNING *
  `;

  const result: QueryResult<HabitRow> = await query(sql, values);
  return result.rows[0];
}

/**
 * Eliminar un hábito (elimina también sus entradas por CASCADE)
 */
export async function deleteHabit(habitId: string): Promise<void> {
  const sql = 'DELETE FROM habits WHERE id = $1';
  await query(sql, [habitId]);
}

/**
 * Agregar o actualizar una entrada de hábito
 */
export async function upsertHabitEntry(
  habitId: string,
  entry: {
    date: string;
    completed: boolean;
    journal?: string;
    isExtra?: boolean;
  }
): Promise<HabitEntryRow> {
  const sql = `
    INSERT INTO habit_entries (habit_id, entry_date, completed, journal, is_extra)
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (habit_id, entry_date, is_extra)
    DO UPDATE SET
      completed = EXCLUDED.completed,
      journal = EXCLUDED.journal,
      updated_at = CURRENT_TIMESTAMP
    RETURNING *
  `;

  const values = [
    habitId,
    entry.date,
    entry.completed,
    entry.journal || null,
    entry.isExtra || false,
  ];

  const result: QueryResult<HabitEntryRow> = await query(sql, values);
  return result.rows[0];
}

/**
 * Actualizar los hábitos completos de un usuario (usado en migración)
 */
export async function updateUserHabits(
  userId: string,
  habits: FirestoreHabit[]
): Promise<void> {
  await transaction(async (client: PoolClient) => {
    // Eliminar hábitos existentes del usuario
    await client.query('DELETE FROM habits WHERE user_id = $1', [userId]);

    // Insertar nuevos hábitos
    for (const habit of habits) {
      const habitResult = await client.query(
        `INSERT INTO habits (id, user_id, name, category, description, duration)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [habit.id, userId, habit.name, habit.category, habit.description, habit.duration]
      );

      const habitId = habitResult.rows[0].id;

      // Insertar entradas del hábito
      for (const entry of habit.entries || []) {
        await client.query(
          `INSERT INTO habit_entries (habit_id, entry_date, completed, journal, is_extra)
           VALUES ($1, $2, $3, $4, $5)`,
          [habitId, entry.date, entry.completed, entry.journal || null, entry.isExtra || false]
        );
      }
    }
  });
}

/**
 * Obtener racha actual de un hábito
 */
export async function getCurrentStreak(habitId: string): Promise<number> {
  const sql = `
    WITH RECURSIVE streak AS (
      SELECT 
        entry_date,
        completed,
        1 as streak_length
      FROM habit_entries
      WHERE habit_id = $1 AND entry_date = CURRENT_DATE AND completed = true
      
      UNION ALL
      
      SELECT 
        he.entry_date,
        he.completed,
        s.streak_length + 1
      FROM habit_entries he
      JOIN streak s ON he.habit_id = $1 
        AND he.entry_date = s.entry_date - INTERVAL '1 day'
      WHERE he.completed = true
    )
    SELECT COALESCE(MAX(streak_length), 0) as current_streak
    FROM streak
  `;

  const result = await query(sql, [habitId]);
  return result.rows[0]?.current_streak || 0;
}

/**
 * Obtener progreso del hábito
 */
export async function getHabitProgress(habitId: string) {
  const sql = `
    SELECT 
      COUNT(*) as total_entries,
      COUNT(CASE WHEN completed THEN 1 END) as completed_entries,
      ROUND(
        (COUNT(CASE WHEN completed THEN 1 END)::NUMERIC / 
        NULLIF(COUNT(*), 0)) * 100, 
        2
      ) as completion_percentage
    FROM habit_entries
    WHERE habit_id = $1
  `;

  const result = await query(sql, [habitId]);
  return result.rows[0];
}
