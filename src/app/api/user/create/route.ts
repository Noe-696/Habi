/**
 * API Route: Crear usuario en PostgreSQL
 * POST /api/user/create
 */

import { NextRequest, NextResponse } from 'next/server';
import { upsertUser } from '@/lib/repositories/user.repository';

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
    const { displayName, email, theme, role, gender } = body;

    const user = await upsertUser({
      uid,
      displayName: displayName || 'Usuario',
      email: email || null,
      theme: theme || 'light',
      role: role || 'user',
      gender,
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error('Error creando usuario:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
