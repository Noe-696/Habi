import { NextRequest, NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/habitos_db',
});

// GET - Obtener todas las categorías
export async function GET() {
  try {
    const query = `
      SELECT 
        c.id,
        c.name,
        c.description,
        c.icon_name as "iconName",
        c.color,
        c.is_active as "isActive",
        c.created_at as "createdAt",
        COUNT(h.id) as "habitsCount"
      FROM habit_categories c
      LEFT JOIN habits h ON h.category = c.name
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `;

    const result = await pool.query(query);

    return NextResponse.json({ categories: result.rows }, { status: 200 });
  } catch (error: any) {
    console.error('Error fetching categories:', error);
    console.error('Error details:', {
      message: error?.message,
      code: error?.code,
      detail: error?.detail
    });
    return NextResponse.json(
      { error: error?.message || 'Error al obtener categorías', details: error?.detail },
      { status: 500 }
    );
  }
}

// POST - Crear nueva categoría
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, iconName, color, isActive } = body;

    if (!name || !description) {
      return NextResponse.json(
        { error: 'Nombre y descripción son requeridos' },
        { status: 400 }
      );
    }

    const query = `
      INSERT INTO habit_categories (name, description, icon_name, color, is_active)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    const result = await pool.query(query, [
      name,
      description,
      iconName || 'Folder',
      color || '#388E3C',
      isActive !== undefined ? isActive : true
    ]);

    return NextResponse.json({ 
      message: 'Categoría creada exitosamente',
      category: result.rows[0]
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating category:', error);
    return NextResponse.json(
      { error: 'Error al crear categoría' },
      { status: 500 }
    );
  }
}

// PATCH - Actualizar categoría
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, description, iconName, color, isActive } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'ID de categoría es requerido' },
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
    if (color !== undefined) {
      updates.push(`color = $${paramIndex}`);
      params.push(color);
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
      UPDATE habit_categories 
      SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Categoría no encontrada' },
        { status: 404 }
      );
    }

    return NextResponse.json({ 
      message: 'Categoría actualizada exitosamente',
      category: result.rows[0]
    }, { status: 200 });
  } catch (error) {
    console.error('Error updating category:', error);
    return NextResponse.json(
      { error: 'Error al actualizar categoría' },
      { status: 500 }
    );
  }
}

// DELETE - Eliminar categoría
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'ID de categoría es requerido' },
        { status: 400 }
      );
    }

    // Verificar si hay hábitos usando esta categoría
    // Primero obtener el nombre de la categoría
    const categoryQuery = 'SELECT name FROM habit_categories WHERE id = $1';
    const categoryResult = await pool.query(categoryQuery, [id]);
    
    if (categoryResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Categoría no encontrada' },
        { status: 404 }
      );
    }
    
    const categoryName = categoryResult.rows[0].name;
    const checkQuery = 'SELECT COUNT(*) as count FROM habits WHERE category = $1';
    const checkResult = await pool.query(checkQuery, [categoryName]);

    if (parseInt(checkResult.rows[0].count) > 0) {
      return NextResponse.json(
        { error: 'No se puede eliminar. Hay hábitos asociados a esta categoría.' },
        { status: 400 }
      );
    }

    const query = 'DELETE FROM habit_categories WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Categoría no encontrada' },
        { status: 404 }
      );
    }

    return NextResponse.json({ 
      message: 'Categoría eliminada exitosamente'
    }, { status: 200 });
  } catch (error) {
    console.error('Error deleting category:', error);
    return NextResponse.json(
      { error: 'Error al eliminar categoría' },
      { status: 500 }
    );
  }
}
