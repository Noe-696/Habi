# 🔧 SOLUCIÓN: Panel de Admin No Muestra Notificaciones y Metas

## ❌ Problema
Al entrar como administrador, las secciones de **Notificaciones** y **Metas Comunitarias** no funcionan porque **las tablas no existen en la base de datos**.

## ✅ Solución (3 Opciones)

### OPCIÓN 1: Script Automático (Recomendado)
```bash
ejecutar-migracion-completa.bat
```
**Contraseña:** `postgres`

---

### OPCIÓN 2: Script Simple
```bash
run-migration-003.bat
```
**Contraseña:** `postgres`

---

### OPCIÓN 3: Manual con psql
Abre **PowerShell** o **CMD** y ejecuta:

```bash
cd "c:\Users\ACER\Desktop\H-bitos-Ctrl-Alt-Ingenieros--main"
psql -U postgres -d habitos_db -f database\migrations\003_add_admin_tables.sql
```

---

## 📊 Verificar que Funcionó

Ejecuta este script:
```bash
verificar-tablas.bat
```

Deberías ver:
- ✅ 10 categorías
- ✅ 5 retos comunitarios
- ✅ 4 notificaciones

---

## 🔍 Si las Tablas Ya Existen

Si recibes error que dice "la tabla ya existe", solo necesitas agregar los datos:

```sql
-- Abre psql
psql -U postgres -d habitos_db

-- Copia y pega esto:
INSERT INTO community_challenges (name, description, goal_description, target_value, current_value, start_date, end_date, reward_xp, is_active) VALUES
    ('🏃 Reto de Noviembre: 1000 Kilómetros', 'Sumemos entre todos 1000 kilómetros caminando, corriendo o en bicicleta este mes', 'Kilómetros recorridos en total por la comunidad', 1000, 0, CURRENT_DATE, CURRENT_DATE + INTERVAL '30 days', 500, true),
    ('📚 Maratón de Lectura', 'Leamos juntos 100 libros como comunidad antes de fin de año', 'Libros completados por todos los participantes', 100, 0, CURRENT_DATE, CURRENT_DATE + INTERVAL '60 days', 300, true),
    ('💧 Hidratación Total', 'Bebamos 10,000 litros de agua entre todos este mes', 'Litros de agua consumidos por la comunidad', 10000, 0, CURRENT_DATE - INTERVAL '15 days', CURRENT_DATE + INTERVAL '15 days', 200, true)
ON CONFLICT DO NOTHING;

INSERT INTO notifications (title, message, type, target_audience, recipient_count) VALUES
    ('🎉 ¡Bienvenido a HealthyHabits!', 'Gracias por unirte a nuestra comunidad. Comienza creando tu primer hábito.', 'info', 'all', 0),
    ('🏆 Nuevos Retos Disponibles', 'Hemos lanzado nuevos retos comunitarios. ¡Únete ahora!', 'success', 'active', 0)
ON CONFLICT DO NOTHING;
```

---

## 🚀 Después de Ejecutar

1. **Reinicia el servidor:**
   ```bash
   npm run dev
   ```

2. **Ingresa como admin** y ve a:
   - Panel Admin → **Metas Comunitarias** ✅
   - Panel Admin → **Notificaciones** ✅

3. **Deberías ver:**
   - 5 retos comunitarios activos
   - 4 notificaciones del sistema
   - Formularios para crear nuevos

---

## 📋 Ruta de los Enlaces

Desde el Panel de Admin:
- **Metas Comunitarias** → `/admin/metas`
- **Notificaciones** → `/admin/notificaciones`
- **Reportes** → `/admin/reportes` (corregido)

---

## ⚠️ Notas Importantes

- Las páginas **SÍ existen** en el código
- El problema es que **las tablas no están en la BD**
- Después de ejecutar la migración, todo funcionará
- Los datos de ejemplo se agregan automáticamente

---

## 🆘 Si Nada Funciona

Ejecuta esto paso a paso:

```bash
# 1. Verificar que estás en el directorio correcto
cd "c:\Users\ACER\Desktop\H-bitos-Ctrl-Alt-Ingenieros--main"

# 2. Conectar a PostgreSQL
psql -U postgres -d habitos_db

# 3. Ver si las tablas existen
\dt habit_categories
\dt community_challenges
\dt notifications

# 4. Si NO existen, ejecutar la migración desde dentro de psql
\i database/migrations/003_add_admin_tables.sql

# 5. Salir
\q
```

---

**¡Ejecuta `ejecutar-migracion-completa.bat` ahora para resolver todo!**
