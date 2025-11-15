# Script para crear las tablas necesarias para el panel admin

## Opción 1: Ejecutar el script batch
```bash
run-migration-003.bat
```

## Opción 2: Ejecutar manualmente
Abre pgAdmin o psql y ejecuta el archivo: `database/migrations/003_add_admin_tables.sql`

## Opción 3: Copiar y pegar en psql
```bash
psql -U postgres -d habitos_db
```

Luego copia y pega el contenido del archivo `003_add_admin_tables.sql`

## Verificar que las tablas se crearon
```sql
-- Verificar tablas
\dt habit_categories
\dt community_challenges
\dt challenge_participants

-- Verificar categorías iniciales
SELECT * FROM habit_categories;
```

## Tablas creadas:
1. **habit_categories** - Categorías predefinidas para hábitos
2. **community_challenges** - Retos comunitarios
3. **challenge_participants** - Participantes de los retos

## Datos iniciales:
Se crean 10 categorías predefinidas:
- Salud
- Ejercicio
- Alimentación
- Productividad
- Estudio
- Finanzas
- Social
- Mindfulness
- Creatividad
- Hogar
