/**
 * API Route: Actualizar hábitos del usuario
 * PUT /api/user/habits
 */

import { NextRequest, NextResponse } from 'next/server';
import { updateUserHabits } from '@/lib/repositories/habit.repository';

export async function PUT(request: NextRequest) {
  try {
    const uid = request.headers.get('x-user-id');
    
    if (!uid) {
      return NextResponse.json(
        { error: 'No autorizado' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { habits } = body;

    if (!Array.isArray(habits)) {
      return NextResponse.json(
        { error: 'Los hábitos deben ser un array' },
        { status: 400 }
      );
    }

    await updateUserHabits(uid, habits);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error actualizando hábitos:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
