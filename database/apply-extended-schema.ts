/**
 * Script para ejecutar el schema extendido en PostgreSQL
 */

import dotenv from 'dotenv';
import { pool } from '../src/lib/db';
import * as fs from 'fs';
import * as path from 'path';

dotenv.config({ path: '.env.local' });

async function executeExtendedSchema() {
  try {
    console.log('📖 Leyendo schema extendido...');
    
    const schemaPath = path.join(__dirname, 'schema-extended.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    
    console.log('🔄 Ejecutando schema extendido en PostgreSQL...\n');
    
    await pool.query(schema);
    
    console.log('\n✅ Schema extendido ejecutado exitosamente!');
    console.log('\n📊 Tablas nuevas creadas:');
    console.log('  ✓ terms_and_conditions - Términos y condiciones');
    console.log('  ✓ user_terms_acceptance - Registro de aceptación');
    console.log('  ✓ badges - Sistema de insignias');
    console.log('  ✓ user_badges - Insignias obtenidas');
    console.log('  ✓ user_levels - Niveles de progreso');
    console.log('  ✓ community_challenges - Retos comunitarios');
    console.log('  ✓ challenge_participants - Participantes en retos');
    console.log('  ✓ progress_reports - Reportes de progreso');
    console.log('  ✓ habit_categories - Categorías de hábitos');
    console.log('  ✓ notifications - Sistema de notificaciones');
    
    console.log('\n📝 Campos añadidos a tablas existentes:');
    console.log('  ✓ users: birth_date, city, occupation, terms_accepted');
    console.log('  ✓ habits: goal_description, frequency_type, start_date, status');
    console.log('  ✓ habit_entries: satisfaction_level');
    
    console.log('\n🎯 Funcionalidades implementadas:');
    console.log('  ✓ Sistema completo de términos y condiciones');
    console.log('  ✓ Perfil de usuario extendido');
    console.log('  ✓ Sistema de insignias y logros');
    console.log('  ✓ Niveles de progreso (Principiante → Maestro)');
    console.log('  ✓ Retos comunitarios con ranking');
    console.log('  ✓ Reportes de progreso automáticos');
    console.log('  ✓ Categorías gestionables por admin');
    console.log('  ✓ Sistema de notificaciones masivas');
    console.log('  ✓ Nivel de satisfacción en entradas diarias');
    
    await pool.end();
    process.exit(0);
  } catch (error: any) {
    console.error('\n❌ Error ejecutando schema:', error.message);
    await pool.end();
    process.exit(1);
  }
}

executeExtendedSchema();
