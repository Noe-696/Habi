/**
 * Script para probar las APIs de PostgreSQL
 * Ejecutar con: npx tsx database/test-apis.ts
 */

import 'dotenv/config';

const BASE_URL = 'http://localhost:9002';
const TEST_USER_ID = 'demo-user-001';

async function testAPIs() {
  console.log('🧪 Probando APIs de PostgreSQL...\n');

  try {
    // Test 1: Obtener usuario
    console.log('1️⃣ Test: GET /api/user');
    const userResponse = await fetch(`${BASE_URL}/api/user`, {
      headers: {
        'x-user-id': TEST_USER_ID,
      },
    });

    if (userResponse.ok) {
      const userData = await userResponse.json();
      console.log('✓ Usuario obtenido:');
      console.log(`   Nombre: ${userData.displayName}`);
      console.log(`   Email: ${userData.email}`);
      console.log(`   XP: ${userData.xp}`);
      console.log(`   Hábitos: ${userData.habits?.length || 0}`);
    } else {
      console.log(`✗ Error: ${userResponse.status} ${userResponse.statusText}`);
    }

    console.log('');

    // Test 2: Obtener hábitos
    console.log('2️⃣ Test: GET /api/habits');
    const habitsResponse = await fetch(`${BASE_URL}/api/habits`, {
      headers: {
        'x-user-id': TEST_USER_ID,
      },
    });

    if (habitsResponse.ok) {
      const habits = await habitsResponse.json();
      console.log(`✓ Hábitos obtenidos: ${habits.length}`);
      habits.forEach((habit: any, index: number) => {
        console.log(`   ${index + 1}. ${habit.name} (${habit.entries?.length || 0} entradas)`);
      });
    } else {
      console.log(`✗ Error: ${habitsResponse.status} ${habitsResponse.statusText}`);
    }

    console.log('');

    // Test 3: Verificar que el servidor esté en modo PostgreSQL
    console.log('3️⃣ Verificando configuración...');
    console.log(`   NEXT_PUBLIC_USE_POSTGRES: ${process.env.NEXT_PUBLIC_USE_POSTGRES}`);
    console.log(`   Modo: ${process.env.NEXT_PUBLIC_USE_POSTGRES === 'true' ? '🐘 PostgreSQL' : '🔥 Firestore'}`);

    console.log('\n✅ Tests completados!');
    console.log('\n💡 Próximo paso:');
    console.log('   Abre http://localhost:9002 en tu navegador');
    console.log('   Verifica la consola para ver qué modo está activo');

  } catch (error) {
    console.error('\n❌ Error ejecutando tests:', error);
  }
}

testAPIs();
