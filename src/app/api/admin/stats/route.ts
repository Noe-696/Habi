import { NextRequest, NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/habitos_db',
});

// GET - Obtener estadísticas del dashboard admin
export async function GET() {
  try {
    // Obtener estadísticas en una sola consulta
    const statsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM users WHERE is_active = true) as active_users,
        (SELECT COUNT(*) FROM habits) as total_habits,
        (SELECT COUNT(*) FROM community_challenges WHERE is_active = true) as active_challenges
    `;

    const result = await pool.query(statsQuery);
    const stats = result.rows[0];

    return NextResponse.json({ 
      stats: {
        totalUsers: parseInt(stats.total_users),
        activeUsers: parseInt(stats.active_users),
        totalHabits: parseInt(stats.total_habits),
        activeChallenges: parseInt(stats.active_challenges)
      }
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return NextResponse.json(
      { error: 'Error al obtener estadísticas' },
      { status: 500 }
    );
  }
}
