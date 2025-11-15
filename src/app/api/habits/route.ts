/**
 * API Route: Operaciones de hábitos
 * GET /api/habits - Obtener todos los hábitos del usuario
 * POST /api/habits - Crear nuevo hábito
 * PUT /api/habits/[id] - Actualizar hábito
 * DELETE /api/habits/[id] - Eliminar hábito
 */

import { NextRequest, NextResponse } from 'next/server';
import { getUserHabits, createHabit } from '@/lib/repositories/habit.repository';

export async function GET(request: NextRequest) {
  try {
    const uid = request.headers.get('x-user-id');
    
    if (!uid) {
      return NextResponse.json(
        { error: 'No autorizado' },
        { status: 401 }
      );
    }

    const habits = await getUserHabits(uid);
    return NextResponse.json(habits);
  } catch (error) {
    console.error('Error obteniendo hábitos:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const uid = request.headers.get('x-user-id');
    
    if (!uid) {
      return NextResponse.json(
        { error: 'No autorizado' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { name, category, description, duration, iconName } = body;

    if (!name || !category || !description || !duration) {
      return NextResponse.json(
        { error: 'Faltan campos requeridos' },
        { status: 400 }
      );
    }

    const habit = await createHabit(uid, {
      name,
      category,
      description,
      duration,
      iconName,
    });

    return NextResponse.json(habit, { status: 201 });
  } catch (error) {
    console.error('Error creando hábito:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
