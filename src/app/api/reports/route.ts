/**
 * API Route: Reportes de Usuario
 * GET /api/reports - Obtener estadísticas y reportes del usuario
 */

import { NextRequest, NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/habitos_db',
});

export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');
    
    if (!userId) {
      return NextResponse.json(
        { error: 'No autorizado' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const daysParam = parseInt(searchParams.get('days') || '30');
    const days = isNaN(daysParam) || daysParam < 1 ? 30 : Math.min(daysParam, 365);

    // Estadísticas generales
    const statsQuery = `
      SELECT 
        COUNT(DISTINCT h.id) as total_habits,
        COUNT(DISTINCT h.id) FILTER (
          WHERE EXISTS (
            SELECT 1 FROM habit_entries he 
            WHERE he.habit_id = h.id 
            AND he.entry_date >= CURRENT_DATE - INTERVAL '7 days'
          )
        ) as active_habits,
        COALESCE(
          ROUND(
            (COUNT(he.id) FILTER (WHERE he.completed = true)::NUMERIC / 
            NULLIF(COUNT(he.id), 0)) * 100, 
            2
          ), 
          0
        ) as completion_percentage,
        COUNT(DISTINCT ub.badge_id) as badges_earned
      FROM habits h
      LEFT JOIN habit_entries he ON he.habit_id = h.id 
        AND he.entry_date >= CURRENT_DATE - $2::integer
      LEFT JOIN user_badges ub ON ub.user_id = $1
      WHERE h.user_id = $1
    `;

    const statsResult = await pool.query(statsQuery, [userId, days]);
    const stats = statsResult.rows[0];

    if (!stats) {
      console.error('No stats found for user:', userId);
      return NextResponse.json({
        stats: {
          totalHabits: 0,
          activeHabits: 0,
          completionPercentage: 0,
          badgesEarned: 0,
        },
        categoryStats: [],
        bestHabit: null,
        worstHabit: null,
        recentAchievements: []
      });
    }

    // Cumplimiento por categoría
    const categoryQuery = `
      SELECT 
        h.category,
        '#3b82f6' as color,
        COUNT(DISTINCT h.id) as habits_count,
        COALESCE(
          ROUND(
            (COUNT(he.id) FILTER (WHERE he.completed = true)::NUMERIC / 
            NULLIF(COUNT(he.id), 0)) * 100, 
            0
          ), 
          0
        ) as completion_percentage
      FROM habits h
      LEFT JOIN habit_entries he ON he.habit_id = h.id 
        AND he.entry_date >= CURRENT_DATE - $2::integer
      WHERE h.user_id = $1
      GROUP BY h.category
      HAVING COUNT(DISTINCT h.id) > 0
      ORDER BY completion_percentage DESC
    `;

    const categoryResult = await pool.query(categoryQuery, [userId, days]);

    // Hábito más consistente
    const bestHabitQuery = `
      SELECT 
        h.name,
        COUNT(he.id) FILTER (WHERE he.completed = true) as completed_count,
        COUNT(he.id) as total_count,
        ROUND(
          (COUNT(he.id) FILTER (WHERE he.completed = true)::NUMERIC / 
          NULLIF(COUNT(he.id), 0)) * 100, 
          0
        ) as completion_percentage
      FROM habits h
      LEFT JOIN habit_entries he ON he.habit_id = h.id 
        AND he.entry_date >= CURRENT_DATE - $2::integer
      WHERE h.user_id = $1
      GROUP BY h.id, h.name
      HAVING COUNT(he.id) > 0
      ORDER BY completion_percentage DESC, completed_count DESC
      LIMIT 1
    `;

    const bestHabitResult = await pool.query(bestHabitQuery, [userId, days]);

    // Hábito que necesita atención
    const worstHabitQuery = `
      SELECT 
        h.name,
        COUNT(he.id) FILTER (WHERE he.completed = true) as completed_count,
        COUNT(he.id) as total_count,
        ROUND(
          (COUNT(he.id) FILTER (WHERE he.completed = true)::NUMERIC / 
          NULLIF(COUNT(he.id), 0)) * 100, 
          0
        ) as completion_percentage
      FROM habits h
      LEFT JOIN habit_entries he ON he.habit_id = h.id 
        AND he.entry_date >= CURRENT_DATE - $2::integer
      WHERE h.user_id = $1
      GROUP BY h.id, h.name
      HAVING COUNT(he.id) > 0
      ORDER BY completion_percentage ASC, completed_count ASC
      LIMIT 1
    `;

    const worstHabitResult = await pool.query(worstHabitQuery, [userId, days]);

    // Logros recientes
    const achievementsQuery = `
      SELECT 
        b.name,
        b.description,
        b.icon_name as "iconName",
        ub.earned_at as "earnedAt"
      FROM user_badges ub
      JOIN badges b ON b.id = ub.badge_id
      WHERE ub.user_id = $1
        AND ub.earned_at >= CURRENT_DATE - $2::integer
      ORDER BY ub.earned_at DESC
      LIMIT 5
    `;

    const achievementsResult = await pool.query(achievementsQuery, [userId, days]);

    return NextResponse.json({
      stats: {
        totalHabits: Number(stats.total_habits) || 0,
        activeHabits: Number(stats.active_habits) || 0,
        completionPercentage: Number(stats.completion_percentage) || 0,
        badgesEarned: Number(stats.badges_earned) || 0,
      },
      categoryStats: categoryResult.rows.map((row: any) => ({
        category: row.category,
        color: row.color,
        habitsCount: Number(row.habits_count) || 0,
        completionPercentage: Number(row.completion_percentage) || 0
      })),
      bestHabit: bestHabitResult.rows[0] ? {
        name: bestHabitResult.rows[0].name,
        completedCount: Number(bestHabitResult.rows[0].completed_count) || 0,
        totalCount: Number(bestHabitResult.rows[0].total_count) || 0,
        completionPercentage: Number(bestHabitResult.rows[0].completion_percentage) || 0
      } : null,
      worstHabit: worstHabitResult.rows[0] ? {
        name: worstHabitResult.rows[0].name,
        completedCount: Number(worstHabitResult.rows[0].completed_count) || 0,
        totalCount: Number(worstHabitResult.rows[0].total_count) || 0,
        completionPercentage: Number(worstHabitResult.rows[0].completion_percentage) || 0
      } : null,
      recentAchievements: achievementsResult.rows
    });
  } catch (error: any) {
    console.error('Error fetching reports:', error);
    console.error('Error details:', {
      message: error?.message,
      code: error?.code,
      detail: error?.detail,
      stack: error?.stack
    });
    return NextResponse.json(
      { error: error?.message || 'Error al obtener reportes', details: error?.detail },
      { status: 500 }
    );
  }
}
