import { NextRequest, NextResponse } from 'next/server';
import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/habitos_db',
});

// GET - Obtener todas las notificaciones
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const status = searchParams.get('status');

    let query = `
      SELECT 
        id,
        title,
        message,
        type,
        target_audience as "targetAudience",
        created_at as "sentAt",
        created_by as "sentBy",
        recipient_count as "recipientCount",
        'sent' as status
      FROM notifications
      WHERE 1=1
    `;

    const params: any[] = [];
    let paramIndex = 1;

    if (type && type !== 'all') {
      query += ` AND type = $${paramIndex}`;
      params.push(type);
      paramIndex++;
    }

    query += ` ORDER BY created_at DESC LIMIT 50`;

    const result = await pool.query(query, params);

    return NextResponse.json({ notifications: result.rows }, { status: 200 });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json(
      { error: 'Error al obtener notificaciones' },
      { status: 500 }
    );
  }
}

// POST - Enviar nueva notificación
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, message, type, targetAudience, createdBy } = body;

    if (!title || !message || !type || !targetAudience) {
      return NextResponse.json(
        { error: 'Título, mensaje, tipo y destinatarios son requeridos' },
        { status: 400 }
      );
    }

    // Calcular número de destinatarios según el público objetivo
    let recipientCountQuery = 'SELECT COUNT(*) as count FROM users WHERE 1=1';
    const recipientParams: any[] = [];
    
    if (targetAudience === 'active') {
      recipientCountQuery += ' AND is_active = true';
    } else if (targetAudience === 'inactive') {
      recipientCountQuery += ' AND is_active = false';
    } else if (targetAudience === 'admins') {
      recipientCountQuery += " AND role = 'admin'";
    }

    const countResult = await pool.query(recipientCountQuery, recipientParams);
    const recipientCount = parseInt(countResult.rows[0].count);

    // Insertar la notificación
    const query = `
      INSERT INTO notifications 
      (title, message, type, target_audience, created_by, recipient_count)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    const result = await pool.query(query, [
      title,
      message,
      type,
      targetAudience,
      createdBy || 'Admin',
      recipientCount
    ]);

    // TODO: Aquí se podría implementar el envío real de notificaciones
    // por email, push notifications, etc.

    return NextResponse.json({ 
      message: 'Notificación enviada exitosamente',
      notification: result.rows[0],
      recipientCount
    }, { status: 201 });
  } catch (error) {
    console.error('Error sending notification:', error);
    return NextResponse.json(
      { error: 'Error al enviar notificación' },
      { status: 500 }
    );
  }
}

// GET estadísticas de notificaciones
export async function PUT(request: NextRequest) {
  try {
    const statsQuery = `
      SELECT 
        COUNT(*) as total,
        SUM(recipient_count) as total_recipients,
        COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as this_week
      FROM notifications
    `;

    const result = await pool.query(statsQuery);

    return NextResponse.json({ 
      stats: result.rows[0]
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching notification stats:', error);
    return NextResponse.json(
      { error: 'Error al obtener estadísticas' },
      { status: 500 }
    );
  }
}
