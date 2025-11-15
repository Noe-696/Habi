# 🚀 EJECUTAR MIGRACIÓN EN pgAdmin 4

## La contraseña "postgres" NO funciona en la terminal

Pero podemos usar pgAdmin 4 que ya tiene tu contraseña guardada.

---

## 📋 PASOS SIMPLES:

### 1. Abre pgAdmin 4
   - Busca "pgAdmin" en el menú de Windows
   - O ve a: `C:\Program Files\PostgreSQL\17\pgAdmin 4\bin\pgAdmin4.exe`

### 2. Conecta al servidor
   - En el panel izquierdo, expande **Servers**
   - Click en **PostgreSQL 17**
   - Ingresa tu contraseña (la que usaste al instalar PostgreSQL)
   - Marca "Save Password" para no ingresarla de nuevo

### 3. Abre Query Tool
   - Expande: **PostgreSQL 17** → **Databases** → **habitos_db**
   - Click derecho en **habitos_db**
   - Selecciona **Query Tool**

### 4. Carga el archivo SQL
   - En Query Tool, click en el ícono de carpeta 📁 (Open File)
   - O usa **File** → **Open**
   - Navega a: `c:\Users\ACER\Desktop\H-bitos-Ctrl-Alt-Ingenieros--main\database\migrations\003_add_admin_tables.sql`
   - Click **Open**

### 5. Ejecuta la migración
   - Click en el botón ▶️ **Execute/Run** (o presiona F5)
   - Espera a que termine (debería tomar unos segundos)

### 6. Verifica el resultado
   Deberías ver en la pestaña "Messages":
   ```
   CREATE EXTENSION
   CREATE TABLE
   CREATE TABLE
   CREATE TABLE
   CREATE TABLE
   CREATE INDEX
   ...
   INSERT 0 10  (categorías creadas)
   INSERT 0 5   (retos creados)
   INSERT 0 4   (notificaciones creadas)
   ```

---

## ✅ Verificar que funcionó

En Query Tool, ejecuta esto:

```sql
SELECT COUNT(*) as categorias FROM habit_categories;
SELECT COUNT(*) as retos FROM community_challenges;
SELECT COUNT(*) as notificaciones FROM notifications;
```

Deberías ver:
- **10 categorías**
- **5 retos**
- **4 notificaciones**

---

## 🎯 Después de ejecutar

1. **Cierra y reinicia el servidor Next.js:**
   ```bash
   # Detén el servidor (Ctrl+C)
   npm run dev
   ```

2. **Ingresa como administrador**

3. **Navega a:**
   - Panel Admin → **Metas Comunitarias** ✅
   - Panel Admin → **Notificaciones** ✅
   - Panel Admin → **Categorías** ✅

4. **¡Todo debería funcionar!** 🎉

---

## 🔍 Si necesitas tu contraseña de PostgreSQL

Prueba estas contraseñas comunes:
- La contraseña de tu Windows
- `root`
- `admin`
- `1234`
- `123456`
- `password`
- Alguna contraseña que uses frecuentemente

---

**La forma más fácil es pgAdmin porque ya tiene tu contraseña guardada. Solo abre el archivo SQL y dale Execute.**
