/**
 * API Route: Operaciones de entradas de hábitos
 * POST /api/habits/[habitId]/entries - Crear/actualizar entrada
 */

import { upsertHabitEntry } from '@/lib/repositories/habit.repository';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ habitId: string }> }
) {
  try {
    const uid = request.headers.get('x-user-id');
    
    if (!uid) {
      return NextResponse.json(
        { error: 'No autorizado' },
        { status: 401 }
      );
    }

    // Await params en Next.js 15
    const { habitId } = await params;

    const body = await request.json();
    const { date, completed, journal, isExtra } = body;

    if (!date || completed === undefined) {
      return NextResponse.json(
        { error: 'Faltan campos requeridos' },
        { status: 400 }
      );
    }

    const entry = await upsertHabitEntry(habitId, {
      date,
      completed,
      journal,
      isExtra,
    });

    return NextResponse.json(entry);
  } catch (error) {
    console.error('Error guardando entrada:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
