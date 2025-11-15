import { NextRequest, NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/habitos_db',
});

// GET - Obtener todas las metas comunitarias
export async function GET() {
  try {
    const query = `
      SELECT 
        c.id,
        c.name,
        c.description,
        c.goal_description as "goalDescription",
        c.common_goal as "commonGoal",
        c.duration_days as "durationDays",
        c.start_date as "startDate",
        c.end_date as "endDate",
        c.max_participants as "maxParticipants",
        c.status,
        c.is_active as "isActive",
        c.created_at as "createdAt",
        COUNT(DISTINCT cp.user_id) as participants
      FROM community_challenges c
      LEFT JOIN challenge_participants cp ON cp.challenge_id = c.id
      GROUP BY c.id
      ORDER BY c.is_active DESC, c.created_at DESC
    `;

    const result = await pool.query(query);

    return NextResponse.json({ challenges: result.rows }, { status: 200 });
  } catch (error: any) {
    console.error('Error fetching challenges:', error);
    console.error('Error details:', {
      message: error?.message,
      code: error?.code,
      detail: error?.detail
    });
    return NextResponse.json(
      { error: error?.message || 'Error al obtener metas comunitarias', details: error?.detail },
      { status: 500 }
    );
  }
}

// POST - Crear nueva meta comunitaria
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, goalDescription, commonGoal, durationDays, startDate, endDate, maxParticipants } = body;

    if (!name || !description || !goalDescription || !durationDays || !startDate || !endDate) {
      return NextResponse.json(
        { error: 'Todos los campos son requeridos' },
        { status: 400 }
      );
    }

    const query = `
      INSERT INTO community_challenges 
      (name, description, goal_description, common_goal, duration_days, start_date, end_date, max_participants, status, is_active)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;

    const result = await pool.query(query, [
      name,
      description,
      goalDescription,
      commonGoal || goalDescription,
      durationDays,
      startDate,
      endDate,
      maxParticipants || null,
      'active',
      true
    ]);

    return NextResponse.json({ 
      message: 'Meta comunitaria creada exitosamente',
      challenge: result.rows[0]
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating challenge:', error);
    return NextResponse.json(
      { error: 'Error al crear meta comunitaria' },
      { status: 500 }
    );
  }
}

// PATCH - Actualizar meta comunitaria
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, description, goalDescription, commonGoal, durationDays, startDate, endDate, maxParticipants, isActive, status } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'ID de meta es requerido' },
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
    if (goalDescription !== undefined) {
      updates.push(`goal_description = $${paramIndex}`);
      params.push(goalDescription);
      paramIndex++;
    }
    if (commonGoal !== undefined) {
      updates.push(`common_goal = $${paramIndex}`);
      params.push(commonGoal);
      paramIndex++;
    }
    if (durationDays !== undefined) {
      updates.push(`duration_days = $${paramIndex}`);
      params.push(durationDays);
      paramIndex++;
    }
    if (startDate !== undefined) {
      updates.push(`start_date = $${paramIndex}`);
      params.push(startDate);
      paramIndex++;
    }
    if (endDate !== undefined) {
      updates.push(`end_date = $${paramIndex}`);
      params.push(endDate);
      paramIndex++;
    }
    if (maxParticipants !== undefined) {
      updates.push(`max_participants = $${paramIndex}`);
      params.push(maxParticipants);
      paramIndex++;
    }
    if (status !== undefined) {
      updates.push(`status = $${paramIndex}`);
      params.push(status);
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

    params.push(id);
    const query = `
      UPDATE community_challenges 
      SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Meta comunitaria no encontrada' },
        { status: 404 }
      );
    }

    return NextResponse.json({ 
      message: 'Meta comunitaria actualizada exitosamente',
      challenge: result.rows[0]
    }, { status: 200 });
  } catch (error) {
    console.error('Error updating challenge:', error);
    return NextResponse.json(
      { error: 'Error al actualizar meta comunitaria' },
      { status: 500 }
    );
  }
}

// DELETE - Eliminar meta comunitaria
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'ID de meta es requerido' },
        { status: 400 }
      );
    }

    // Eliminar participantes primero
    await pool.query('DELETE FROM challenge_participants WHERE challenge_id = $1', [id]);

    // Luego eliminar la meta
    const query = 'DELETE FROM community_challenges WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Meta comunitaria no encontrada' },
        { status: 404 }
      );
    }

    return NextResponse.json({ 
      message: 'Meta comunitaria eliminada exitosamente'
    }, { status: 200 });
  } catch (error) {
    console.error('Error deleting challenge:', error);
    return NextResponse.json(
      { error: 'Error al eliminar meta comunitaria' },
      { status: 500 }
    );
  }
}
