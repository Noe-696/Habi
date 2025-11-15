/**
 * API Route: Ranking Global
 * GET /api/ranking - Obtener ranking de usuarios por XP
 */

import { NextRequest, NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/habitos_db',
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limitParam = parseInt(searchParams.get('limit') || '50');
    const limit = isNaN(limitParam) || limitParam < 1 ? 50 : Math.min(limitParam, 500);
    const userId = searchParams.get('userId');

    // Obtener ranking global
    const rankingQuery = `
      WITH ranked_users AS (
        SELECT 
          u.uid,
          u.display_name as "displayName",
          u.email,
          u.photo_url as "photoURL",
          u.xp,
          u.level,
          u.current_streak as "currentStreak",
          COUNT(DISTINCT ub.badge_id) as "badgesCount",
          COUNT(DISTINCT h.id) FILTER (WHERE h.created_at >= NOW() - INTERVAL '30 days') as "activeHabits",
          ROW_NUMBER() OVER (ORDER BY u.xp DESC, u.current_streak DESC) as rank
        FROM users u
        LEFT JOIN user_badges ub ON ub.user_id = u.uid
        LEFT JOIN habits h ON h.user_id = u.uid
        WHERE u.is_active = true
        GROUP BY u.uid, u.display_name, u.email, u.photo_url, u.xp, u.level, u.current_streak
        ORDER BY u.xp DESC, u.current_streak DESC
        LIMIT $1
      )
      SELECT * FROM ranked_users
    `;

    const result = await pool.query(rankingQuery, [limit]);

    // Si se proporciona userId, también obtener su posición
    let userPosition = null;
    if (userId) {
      const positionQuery = `
        WITH ranked_users AS (
          SELECT 
            uid,
            ROW_NUMBER() OVER (ORDER BY xp DESC, current_streak DESC) as rank
          FROM users
          WHERE is_active = true
        )
        SELECT rank FROM ranked_users WHERE uid = $1
      `;
      const posResult = await pool.query(positionQuery, [userId]);
      userPosition = posResult.rows[0]?.rank || null;
    }

    return NextResponse.json({
      ranking: result.rows,
      userPosition,
      totalUsers: result.rows.length
    });
  } catch (error: any) {
    console.error('Error fetching ranking:', error);
    console.error('Error details:', {
      message: error?.message,
      code: error?.code,
      detail: error?.detail
    });
    return NextResponse.json(
      { error: error?.message || 'Error al obtener ranking', details: error?.detail },
      { status: 500 }
    );
  }
}
