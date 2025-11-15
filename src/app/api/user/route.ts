/**
 * API Route: Obtener datos del usuario autenticado
 * GET /api/user
 */

import { NextRequest, NextResponse } from 'next/server';
import { getUserWithHabits } from '@/lib/repositories/user.repository';

export async function GET(request: NextRequest) {
  try {
    // Obtener el UID del header de autorización
    const uid = request.headers.get('x-user-id');
    
    if (!uid) {
      return NextResponse.json(
        { error: 'No autorizado' },
        { status: 401 }
      );
    }

    // Obtener usuario con sus hábitos desde PostgreSQL
    const user = await getUserWithHabits(uid);

    if (!user) {
      return NextResponse.json(
        { error: 'Usuario no encontrado' },
        { status: 404 }
      );
    }

    return NextResponse.json(user);
  } catch (error: any) {
    console.error('❌ Error obteniendo usuario:', error.message);
    
    // Si es un error de conexión a la base de datos
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
      return NextResponse.json(
        { error: 'Base de datos no disponible' },
        { status: 503 }
      );
    }
    
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}
