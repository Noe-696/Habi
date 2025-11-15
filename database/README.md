# Migración de Firebase/Firestore a PostgreSQL

Esta carpeta contiene todos los archivos necesarios para migrar la aplicación de Hábitos desde Firebase/Firestore a PostgreSQL.

## 📁 Archivos Incluidos

- `schema.sql` - Esquema completo de la base de datos PostgreSQL
- `migration-script.js` - Script de Node.js para exportar datos de Firestore
- `migration-queries.sql` - Queries útiles para la migración y validación
- `README.md` - Este archivo

## 🗃️ Estructura de la Base de Datos

### Tablas Principales

1. **users** - Información de usuarios
2. **habits** - Hábitos creados por los usuarios
3. **habit_entries** - Entradas diarias de seguimiento
4. **forum_categories** - Categorías del foro
5. **forum_messages** - Mensajes del foro
6. **category_suggestions** - Sugerencias de categorías
7. **user_followed_categories** - Relación usuarios-categorías seguidas
8. **chat_history** - Historial de conversaciones con IA (opcional)

### Vistas Incluidas

- `user_habit_progress` - Resumen de progreso por usuario
- `current_streaks` - Rachas actuales de hábitos
- `user_statistics` - Estadísticas generales de usuarios

## 🚀 Guía de Migración

### Paso 1: Configurar PostgreSQL

```bash
# Instalar PostgreSQL (si no lo tienes)
# Windows: Descargar desde https://www.postgresql.org/download/windows/
# macOS: brew install postgresql
# Linux: sudo apt install postgresql

# Iniciar servicio PostgreSQL
# Windows: Iniciar desde Servicios o pgAdmin
# macOS/Linux: pg_ctl -D /usr/local/var/postgres start
```

### Paso 2: Crear la Base de Datos

```bash
# Conectar a PostgreSQL
psql -U postgres

# Crear la base de datos
CREATE DATABASE habitos_db;

# Conectar a la nueva base de datos
\c habitos_db

# Ejecutar el schema
\i C:/Users/ACER/Desktop/H-bitos-Ctrl-Alt-Ingenieros--main/database/schema.sql
```

O usando la línea de comandos directamente:

```bash
psql -U postgres -d habitos_db -f database/schema.sql
```

### Paso 3: Exportar Datos de Firestore

#### Opción A: Usar el Script de Node.js (Recomendado)

```bash
# Instalar dependencias
npm install firebase-admin

# Configurar credenciales de Firebase
# 1. Ve a Firebase Console > Configuración del proyecto > Cuentas de servicio
# 2. Genera una nueva clave privada
# 3. Guarda el archivo JSON en la carpeta database/

# Ejecutar el script
node database/migration-script.js
```

#### Opción B: Exportación Manual desde Firebase CLI

```bash
# Instalar Firebase CLI
npm install -g firebase-tools

# Login en Firebase
firebase login

# Exportar datos
firebase firestore:export gs://[TU_BUCKET]/export
```

### Paso 4: Importar Datos a PostgreSQL

```bash
# Ejecutar el script de datos migrados
psql -U postgres -d habitos_db -f database/migrated-data.sql

# Verificar la importación
psql -U postgres -d habitos_db -c "SELECT COUNT(*) FROM users;"
psql -U postgres -d habitos_db -c "SELECT COUNT(*) FROM habits;"
```

### Paso 5: Validar la Migración

```sql
-- Conectar a la base de datos
psql -U postgres -d habitos_db

-- Verificar estadísticas de usuarios
SELECT * FROM user_statistics;

-- Verificar progreso de hábitos
SELECT * FROM user_habit_progress;

-- Verificar rachas actuales
SELECT * FROM current_streaks;
```

## 🔧 Configuración de Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto:

```env
# PostgreSQL Configuration
DATABASE_URL=postgresql://postgres:password@localhost:5432/habitos_db
DB_HOST=localhost
DB_PORT=5432
DB_NAME=habitos_db
DB_USER=postgres
DB_PASSWORD=tu_password

# Firebase (mantener durante la transición)
FIREBASE_API_KEY=AIzaSyA-7273k99dvhkPIRMwLfbHWasJ6TThL3I
FIREBASE_AUTH_DOMAIN=administracionmaestra.firebaseapp.com
FIREBASE_PROJECT_ID=administracionmaestra
```

## 📦 Dependencias Necesarias para el Proyecto

```bash
# Instalar cliente de PostgreSQL para Node.js
npm install pg
npm install @types/pg --save-dev

# O usar Prisma (ORM recomendado)
npm install @prisma/client
npm install prisma --save-dev

# Inicializar Prisma
npx prisma init
```

## 🔄 Diferencias Clave entre Firestore y PostgreSQL

| Aspecto | Firestore | PostgreSQL |
|---------|-----------|------------|
| Estructura | Documentos anidados | Tablas relacionales |
| Hábitos | Array dentro de documento user | Tabla separada con FK |
| Entradas | Array dentro de hábito | Tabla separada |
| Consultas | Limitadas, sin JOINs | SQL completo con JOINs |
| Transacciones | Limitadas | ACID completo |
| Índices | Automáticos en campos | Definidos manualmente |

## 📊 Queries Útiles

### Obtener hábitos de un usuario con sus entradas

```sql
SELECT 
    h.*,
    json_agg(
        json_build_object(
            'date', he.entry_date,
            'completed', he.completed,
            'journal', he.journal
        ) ORDER BY he.entry_date
    ) as entries
FROM habits h
LEFT JOIN habit_entries he ON h.id = he.habit_id
WHERE h.user_id = 'USER_ID'
GROUP BY h.id;
```

### Calcular XP total basado en hábitos completados

```sql
SELECT 
    user_id,
    COUNT(CASE WHEN completed THEN 1 END) * 10 as total_xp
FROM habits h
JOIN habit_entries he ON h.id = he.habit_id
GROUP BY user_id;
```

### Obtener racha actual de un hábito

```sql
WITH RECURSIVE streak AS (
    SELECT 
        habit_id,
        entry_date,
        completed,
        1 as streak_length
    FROM habit_entries
    WHERE entry_date = CURRENT_DATE
    
    UNION ALL
    
    SELECT 
        he.habit_id,
        he.entry_date,
        he.completed,
        s.streak_length + 1
    FROM habit_entries he
    JOIN streak s ON he.habit_id = s.habit_id 
        AND he.entry_date = s.entry_date - INTERVAL '1 day'
    WHERE he.completed = true
)
SELECT habit_id, MAX(streak_length) as current_streak
FROM streak
WHERE completed = true
GROUP BY habit_id;
```

## 🛡️ Seguridad y Mejores Prácticas

1. **Usar variables de entorno** para credenciales
2. **Crear usuarios específicos** para la aplicación (no usar 'postgres')
3. **Implementar Row Level Security (RLS)** en PostgreSQL
4. **Hacer backups regulares**:
   ```bash
   pg_dump -U postgres habitos_db > backup_$(date +%Y%m%d).sql
   ```
5. **Usar conexiones SSL** en producción
6. **Implementar rate limiting** y validación de entrada

## 🔄 Mantener Sincronización (Durante Transición)

Si necesitas mantener ambas bases de datos durante la transición:

```javascript
// Ejemplo: Escribir en ambas
async function createHabit(userId, habitData) {
  // PostgreSQL
  await pg.query(
    'INSERT INTO habits (user_id, name, category, description, duration) VALUES ($1, $2, $3, $4, $5)',
    [userId, habitData.name, habitData.category, habitData.description, habitData.duration]
  );
  
  // Firestore (mantener durante transición)
  await db.collection('users').doc(userId).update({
    habits: firebase.firestore.FieldValue.arrayUnion(habitData)
  });
}
```

## 📚 Recursos Adicionales

- [Documentación PostgreSQL](https://www.postgresql.org/docs/)
- [Prisma Docs](https://www.prisma.io/docs)
- [pg (Node.js)](https://node-postgres.com/)
- [Firebase to SQL Migration Guide](https://firebase.google.com/docs/firestore/manage-data/export-import)

## ⚠️ Notas Importantes

1. **Backup**: Siempre haz backup de tus datos de Firestore antes de migrar
2. **Testing**: Prueba la migración en un ambiente de desarrollo primero
3. **Validación**: Verifica que todos los datos se migraron correctamente
4. **Índices**: Los índices mejoran el rendimiento, revisa query plans
5. **Autenticación**: Firebase Auth puede seguir usándose con PostgreSQL

## 🐛 Solución de Problemas

### Error: "relation does not exist"
```sql
-- Verificar que el schema se ejecutó correctamente
\dt
```

### Error de permisos
```sql
-- Otorgar permisos al usuario
GRANT ALL PRIVILEGES ON DATABASE habitos_db TO tu_usuario;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO tu_usuario;
```

### Datos no migrados correctamente
```sql
-- Verificar integridad referencial
SELECT * FROM migration-queries.sql;
```

## 📞 Soporte

Si encuentras problemas durante la migración, revisa:
1. Los logs de PostgreSQL
2. Los mensajes de error del script de migración
3. La validación de datos en `migration-queries.sql`
