import { NextRequest, NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/habitos_db',
});

// GET - Obtener todos los usuarios
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    const isActive = searchParams.get('isActive');
    const search = searchParams.get('search');

    let query = `
      SELECT 
        u.id,
        u.uid,
        u.email,
        u.display_name as "displayName",
        u.photo_url as "photoURL",
        u.role,
        u.is_active as "isActive",
        u.created_at as "createdAt",
        u.xp,
        u.level,
        u.current_streak as "currentStreak",
        COUNT(DISTINCT h.id) as "habitsCount"
      FROM users u
      LEFT JOIN habits h ON h.user_id = u.uid
      WHERE 1=1
    `;

    const params: any[] = [];
    let paramIndex = 1;

    if (role && role !== 'all') {
      query += ` AND u.role = $${paramIndex}`;
      params.push(role);
      paramIndex++;
    }

    if (isActive !== null && isActive !== 'all') {
      query += ` AND u.is_active = $${paramIndex}`;
      params.push(isActive === 'true');
      paramIndex++;
    }

    if (search) {
      query += ` AND (LOWER(u.display_name) LIKE $${paramIndex} OR LOWER(u.email) LIKE $${paramIndex})`;
      params.push(`%${search.toLowerCase()}%`);
      paramIndex++;
    }

    query += ` GROUP BY u.id, u.uid, u.email, u.display_name, u.photo_url, u.role, u.is_active, u.created_at, u.xp, u.level, u.current_streak ORDER BY u.created_at DESC`;

    const result = await pool.query(query, params);

    // Transformar los datos para asegurar tipos correctos
    const users = result.rows.map(row => ({
      ...row,
      habitsCount: parseInt(row.habitsCount) || 0,
      xp: row.xp || 0,
      level: row.level || 1,
      currentStreak: row.currentStreak || 0,
      photoURL: row.photoURL || null,
      displayName: row.displayName || 'Usuario sin nombre'
    }));

    return NextResponse.json({ users }, { status: 200 });
  } catch (error: any) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: error?.message || 'Error al obtener usuarios' },
      { status: 500 }
    );
  }
}

// PATCH - Actualizar usuario (rol o estado)
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, role, isActive } = body;

    if (!userId) {
      return NextResponse.json(
        { error: 'userId es requerido' },
        { status: 400 }
      );
    }

    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (role !== undefined) {
      updates.push(`role = $${paramIndex}`);
      params.push(role);
      paramIndex++;
    }

    if (isActive !== undefined) {
      updates.push(`is_active = $${paramIndex}`);
      params.push(isActive);
      paramIndex++;
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: 'No hay campos para actualizar' },
        { status: 400 }
      );
    }

    params.push(userId);
    const query = `
      UPDATE users 
      SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Usuario no encontrado' },
        { status: 404 }
      );
    }

    return NextResponse.json({ 
      message: 'Usuario actualizado exitosamente',
      user: result.rows[0]
    }, { status: 200 });
  } catch (error: any) {
    console.error('Error updating user:', error);
    return NextResponse.json(
      { error: error?.message || 'Error al actualizar usuario' },
      { status: 500 }
    );
  }
}
