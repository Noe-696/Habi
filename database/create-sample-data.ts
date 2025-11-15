/**
 * Script para crear datos de prueba en PostgreSQL
 * Útil cuando no tienes acceso a Firebase o quieres empezar desde cero
 * 
 * Ejecutar: npx tsx database/create-sample-data.ts
 */

import 'dotenv/config';
import db from '../src/lib/db';
import { upsertUser } from '../src/lib/repositories/user.repository';
import { createHabit, upsertHabitEntry } from '../src/lib/repositories/habit.repository';

async function createSampleData() {
  console.log('🚀 Creando datos de prueba en PostgreSQL...\n');

  try {
    // Crear usuario de prueba
    console.log('👤 Creando usuario de prueba...');
    const user = await upsertUser({
      uid: 'demo-user-001',
      displayName: 'Usuario Demo',
      email: 'demo@habitos.com',
      theme: 'light',
      role: 'user',
      gender: 'otro',
    });
    console.log(`✓ Usuario creado: ${user.display_name}`);

    // Actualizar XP inicial
    await db.query('UPDATE users SET xp = 250 WHERE uid = $1', [user.uid]);
    console.log('✓ XP inicial: 250 puntos\n');

    // Crear hábitos de ejemplo
    console.log('📋 Creando hábitos de ejemplo...\n');

    // Hábito 1: Meditación
    console.log('1. Meditar 10 minutos diarios');
    const habit1 = await createHabit(user.uid, {
      name: 'Meditar 10 minutos',
      category: 'Salud',
      description: 'Practicar meditación mindfulness cada mañana para reducir el estrés y mejorar la concentración.',
      duration: 30,
      iconName: 'brain',
    });

    // Crear entradas para los últimos 7 días
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      await upsertHabitEntry(habit1.id, {
        date: dateStr,
        completed: i < 5, // Completado los últimos 5 días
        journal: i === 0 ? 'Me sentí muy relajado hoy' : undefined,
      });
    }
    console.log('   ✓ 7 entradas creadas (5 completadas)\n');

    // Hábito 2: Leer
    console.log('2. Leer 30 minutos');
    const habit2 = await createHabit(user.uid, {
      name: 'Leer 30 minutos',
      category: 'Productividad',
      description: 'Leer libros de desarrollo personal o ficción para expandir conocimientos.',
      duration: 21,
      iconName: 'book-open',
    });

    for (let i = 0; i < 10; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      await upsertHabitEntry(habit2.id, {
        date: dateStr,
        completed: i % 2 === 0, // Día sí, día no
        journal: i === 0 ? 'Terminé un capítulo muy interesante' : undefined,
      });
    }
    console.log('   ✓ 10 entradas creadas\n');

    // Hábito 3: Ejercicio
    console.log('3. Hacer ejercicio 20 minutos');
    const habit3 = await createHabit(user.uid, {
      name: 'Ejercicio 20 minutos',
      category: 'Salud',
      description: 'Rutina de ejercicios cardiovasculares o de fuerza para mantener la salud física.',
      duration: 30,
      iconName: 'dumbbell',
    });

    for (let i = 0; i < 5; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      await upsertHabitEntry(habit3.id, {
        date: dateStr,
        completed: true,
        journal: i === 0 ? '¡Hoy hice un nuevo record!' : undefined,
      });
    }
    console.log('   ✓ 5 entradas creadas (todas completadas)\n');

    // Hábito 4: Aprender programación
    console.log('4. Estudiar programación');
    const habit4 = await createHabit(user.uid, {
      name: 'Estudiar programación 1 hora',
      category: 'Productividad',
      description: 'Dedicar tiempo a aprender nuevas tecnologías y mejorar habilidades de desarrollo.',
      duration: 60,
      iconName: 'code',
    });

    for (let i = 0; i < 3; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      await upsertHabitEntry(habit4.id, {
        date: dateStr,
        completed: i < 2,
        journal: i === 0 ? 'Completé un tutorial de PostgreSQL' : undefined,
      });
    }
    console.log('   ✓ 3 entradas creadas\n');

    // Crear usuario admin de ejemplo
    console.log('👮 Creando usuario administrador...');
    const admin = await upsertUser({
      uid: 'admin-user-001',
      displayName: 'Admin',
      email: 'admin@habitos.com',
      theme: 'blue',
      role: 'admin',
    });
    await db.query('UPDATE users SET xp = 1000 WHERE uid = $1', [admin.uid]);
    console.log(`✓ Admin creado: ${admin.display_name}\n`);

    // Mostrar resumen
    console.log('='.repeat(50));
    console.log('📊 RESUMEN DE DATOS CREADOS');
    console.log('='.repeat(50));

    const userCount = await db.query('SELECT COUNT(*) FROM users');
    const habitCount = await db.query('SELECT COUNT(*) FROM habits');
    const entryCount = await db.query('SELECT COUNT(*) FROM habit_entries');

    console.log(`✓ Usuarios: ${userCount.rows[0].count}`);
    console.log(`✓ Hábitos: ${habitCount.rows[0].count}`);
    console.log(`✓ Entradas: ${entryCount.rows[0].count}`);
    console.log('='.repeat(50));

    // Mostrar estadísticas del usuario demo
    console.log('\n📈 Estadísticas del Usuario Demo:');
    const stats = await db.query(`
      SELECT 
        COUNT(DISTINCT h.id) as total_habits,
        COUNT(he.id) as total_entries,
        COUNT(CASE WHEN he.completed THEN 1 END) as completed_entries,
        ROUND(
          (COUNT(CASE WHEN he.completed THEN 1 END)::NUMERIC / 
          NULLIF(COUNT(he.id), 0)) * 100, 
          2
        ) as completion_percentage
      FROM users u
      LEFT JOIN habits h ON u.uid = h.user_id
      LEFT JOIN habit_entries he ON h.id = he.habit_id
      WHERE u.uid = $1
      GROUP BY u.uid
    `, [user.uid]);

    const stat = stats.rows[0];
    console.log(`  Hábitos activos: ${stat.total_habits}`);
    console.log(`  Total de entradas: ${stat.total_entries}`);
    console.log(`  Entradas completadas: ${stat.completed_entries}`);
    console.log(`  Porcentaje de éxito: ${stat.completion_percentage}%`);

    console.log('\n✅ ¡Datos de prueba creados exitosamente!');
    console.log('\n💡 Credenciales para testing:');
    console.log('   Usuario: demo@habitos.com');
    console.log('   UID: demo-user-001');
    console.log('\n   Admin: admin@habitos.com');
    console.log('   UID: admin-user-001');

  } catch (error) {
    console.error('\n❌ Error creando datos de prueba:', error);
    process.exit(1);
  } finally {
    await db.closePool();
    console.log('\n🔒 Conexión cerrada');
  }
}

createSampleData();
