# 🔧 SOLUCIÓN: Error de Autenticación PostgreSQL

## ❌ Problema Actual
```
psql: error: falló la conexión al servidor en «localhost» (::1), puerto 5432: 
FATAL: la autentificación password falló para el usuario «postgres»
```

## ✅ SOLUCIONES (Escoge la más fácil)

---

### 🎯 OPCIÓN 1: Usar pgAdmin 4 (MÁS FÁCIL)

1. **Abre pgAdmin 4** desde el menú de Windows
2. Conecta al servidor **PostgreSQL 17** (usa tu contraseña de PostgreSQL)
3. Navega a: **Servers** → **PostgreSQL 17** → **Databases** → **habitos_db**
4. Click derecho en **habitos_db** → **Query Tool**
5. Abre el archivo: `database\migrations\003_add_admin_tables.sql`
6. **Copia todo el contenido** del archivo
7. **Pega** en Query Tool
8. Presiona **F5** o click en ▶️ **Execute**
9. ✅ Listo - Las tablas se crearon

---

### 🎯 OPCIÓN 2: Script con Variable de Entorno

1. Ejecuta:
   ```bash
   ejecutar-migracion-sin-password.bat
   ```

2. Si falla, la contraseña **NO es "postgres"**

3. Necesitas saber tu contraseña real de PostgreSQL

---

### 🎯 OPCIÓN 3: Encontrar tu Contraseña Real

**¿Recuerdas la contraseña que usaste al instalar PostgreSQL 17?**

Prueba estas contraseñas comunes:
- `root`
- `admin`
- `123456`
- `password`
- Tu contraseña de Windows
- (vacío - solo presiona Enter)

Luego ejecuta manualmente:
```bash
set PGPASSWORD=TU_CONTRASEÑA_REAL
"C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -d habitos_db -f database\migrations\003_add_admin_tables.sql
```

---

### 🎯 OPCIÓN 4: Resetear Contraseña de PostgreSQL

Si no recuerdas la contraseña:

1. Abre: `C:\Program Files\PostgreSQL\17\data\pg_hba.conf`
2. Busca la línea que dice:
   ```
   host    all             all             127.0.0.1/32            scram-sha-256
   ```
3. Cámbiala temporalmente a:
   ```
   host    all             all             127.0.0.1/32            trust
   ```
4. Reinicia el servicio PostgreSQL:
   ```bash
   net stop postgresql-x64-17
   net start postgresql-x64-17
   ```
5. Ahora ejecuta sin contraseña:
   ```bash
   "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -d habitos_db -f database\migrations\003_add_admin_tables.sql
   ```
6. **¡IMPORTANTE!** Vuelve a cambiar `trust` por `scram-sha-256` después

---

### 🎯 OPCIÓN 5: Usar DBeaver o Otra Herramienta

Si tienes **DBeaver**, **DataGrip**, o **HeidiSQL**:

1. Conecta a la base de datos `habitos_db`
2. Abre una nueva ventana SQL
3. Pega el contenido de `database\migrations\003_add_admin_tables.sql`
4. Ejecuta

---

## 📊 Verificar que Funcionó

Después de ejecutar la migración con cualquier método, ejecuta:

```bash
verificar-tablas.bat
```

Deberías ver:
- ✅ 10 categorías
- ✅ 5 retos comunitarios
- ✅ 4 notificaciones

---

## 🚀 RECOMENDACIÓN

**La forma MÁS FÁCIL es usar pgAdmin 4** porque:
- Ya tienes la contraseña guardada ahí
- No necesitas escribirla en la terminal
- Es visual y más sencillo
- No hay riesgo de errores de sintaxis

**Pasos rápidos:**
1. Abre pgAdmin 4
2. Query Tool en habitos_db
3. Copia/pega el archivo SQL
4. Ejecuta (F5)
5. ✅ Listo

---

## 🆘 Si TODO Falla

Envíame un screenshot de:
1. pgAdmin 4 mostrando la conexión a habitos_db
2. O el error completo que aparece

---

**Usa pgAdmin 4 - Es la solución más rápida y segura.**
