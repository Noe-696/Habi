import { NextRequest, NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/habitos_db',
});

// GET - Obtener todas las insignias
export async function GET() {
  try {
    const query = `
      SELECT 
        b.id,
        b.name,
        b.description,
        b.icon_name as "iconName",
        b.criteria,
        b.points_value as "pointsValue",
        b.created_at as "createdAt",
        COUNT(ub.user_id) as "usersEarned"
      FROM badges b
      LEFT JOIN user_badges ub ON ub.badge_id = b.id
      GROUP BY b.id
      ORDER BY b.created_at DESC
    `;

    const result = await pool.query(query);

    return NextResponse.json({ badges: result.rows }, { status: 200 });
  } catch (error) {
    console.error('Error fetching badges:', error);
    return NextResponse.json(
      { error: 'Error al obtener insignias' },
      { status: 500 }
    );
  }
}

// POST - Crear nueva insignia
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, iconName, criteria, pointsValue } = body;

    if (!name || !description || !criteria) {
      return NextResponse.json(
        { error: 'Nombre, descripción y criterio son requeridos' },
        { status: 400 }
      );
    }

    const query = `
      INSERT INTO badges (name, description, icon_name, criteria, points_value)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    const result = await pool.query(query, [
      name,
      description,
      iconName || 'Award',
      criteria,
      pointsValue || 10
    ]);

    return NextResponse.json({ 
      message: 'Insignia creada exitosamente',
      badge: result.rows[0]
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating badge:', error);
    return NextResponse.json(
      { error: 'Error al crear insignia' },
      { status: 500 }
    );
  }
}

// PATCH - Actualizar insignia
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, description, iconName, criteria, pointsValue } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'ID de insignia es requerido' },
        { status: 400 }
      );
    }

    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramIndex}`);
      params.push(name);
      paramIndex++;
    }
    if (description !== undefined) {
      updates.push(`description = $${paramIndex}`);
      params.push(description);
      paramIndex++;
    }
    if (iconName !== undefined) {
      updates.push(`icon_name = $${paramIndex}`);
      params.push(iconName);
      paramIndex++;
    }
    if (criteria !== undefined) {
      updates.push(`criteria = $${paramIndex}`);
      params.push(criteria);
      paramIndex++;
    }
    if (pointsValue !== undefined) {
      updates.push(`points_value = $${paramIndex}`);
      params.push(pointsValue);
      paramIndex++;
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: 'No hay campos para actualizar' },
        { status: 400 }
      );
    }

    params.push(id);
    const query = `
      UPDATE badges 
      SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Insignia no encontrada' },
        { status: 404 }
      );
    }

    return NextResponse.json({ 
      message: 'Insignia actualizada exitosamente',
      badge: result.rows[0]
    }, { status: 200 });
  } catch (error) {
    console.error('Error updating badge:', error);
    return NextResponse.json(
      { error: 'Error al actualizar insignia' },
      { status: 500 }
    );
  }
}

// DELETE - Eliminar insignia
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'ID de insignia es requerido' },
        { status: 400 }
      );
    }

    // Eliminar primero las asignaciones de usuarios
    await pool.query('DELETE FROM user_badges WHERE badge_id = $1', [id]);

    // Luego eliminar la insignia
    const query = 'DELETE FROM badges WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Insignia no encontrada' },
        { status: 404 }
      );
    }

    return NextResponse.json({ 
      message: 'Insignia eliminada exitosamente'
    }, { status: 200 });
  } catch (error) {
    console.error('Error deleting badge:', error);
    return NextResponse.json(
      { error: 'Error al eliminar insignia' },
      { status: 500 }
    );
  }
}
