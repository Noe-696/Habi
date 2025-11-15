/**
 * API Route: Actualizar XP del usuario
 * PUT /api/user/xp
 */

import { NextRequest, NextResponse } from 'next/server';
import { updateUserXP } from '@/lib/repositories/user.repository';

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
    const { xp } = body;

    if (typeof xp !== 'number' || xp < 0) {
      return NextResponse.json(
        { error: 'XP inválido' },
        { status: 400 }
      );
    }

    await updateUserXP(uid, xp);

    return NextResponse.json({ success: true, xp });
  } catch (error) {
    console.error('Error actualizando XP:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
