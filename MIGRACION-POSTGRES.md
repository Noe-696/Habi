# 🔄 Migración a PostgreSQL - Guía Completa

## ✅ Estado Actual

Tu aplicación ahora tiene **soporte dual**:
- 🔥 **Firestore** (modo legacy - por defecto)
- 🐘 **PostgreSQL** (modo nuevo - activable)

## 🚀 Cómo Activar PostgreSQL

### 1. Verificar que PostgreSQL esté corriendo

```cmd
npx tsx database/test-connection.ts
```

Deberías ver:
```
✅ Todos los tests pasaron exitosamente!
✓ Usuarios: 2
✓ Hábitos: 4
✓ Entradas: 25
```

### 2. Activar modo PostgreSQL

Edita `.env.local` y cambia:

```env
NEXT_PUBLIC_USE_POSTGRES=true
```

### 3. Reiniciar el servidor de desarrollo

```cmd
npm run dev
```

## 📁 Archivos Creados

### API Routes (Next.js)
- ✅ `/api/user` - Obtener datos del usuario
- ✅ `/api/user/create` - Crear usuario en PostgreSQL
- ✅ `/api/user/habits` - Actualizar hábitos
- ✅ `/api/habits` - CRUD de hábitos
- ✅ `/api/habits/[id]/entries` - Crear/actualizar entradas

### Hooks
- ✅ `use-auth-hybrid.tsx` - Hook de autenticación que soporta ambos modos
- ✅ `use-postgres-auth.tsx` - Hook específico de PostgreSQL

### Repositorios
- ✅ `lib/db.ts` - Cliente PostgreSQL
- ✅ `lib/repositories/user.repository.ts` - Operaciones de usuarios
- ✅ `lib/repositories/habit.repository.ts` - Operaciones de hábitos

## 🔧 Próximos Pasos para Completar la Migración

### Paso 1: Actualizar el Layout Principal

Reemplaza el AuthProvider en `src/app/layout.tsx`:

```tsx
import { AuthProvider } from '@/hooks/use-auth-hybrid';
```

### Paso 2: Actualizar las Páginas

En `src/app/(main)/home/page.tsx`, cambia cómo obtienes los datos:

**Antes (Firestore):**
```tsx
const userData = userDoc?.data();
const habits = userData?.habits || [];
```

**Después (Ambos modos):**
```tsx
const { userData } = useAuth();
const habits = userData?.habits || [];
```

### Paso 3: Actualizar Operaciones de Hábitos

**Antes (Firestore):**
```tsx
await updateDoc(userRef, { habits: updatedHabits });
```

**Después (PostgreSQL):**
```tsx
const token = await user.getIdToken();
await fetch('/api/user/habits', {
  method: 'PUT',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
    'x-user-id': user.uid,
  },
  body: JSON.stringify({ habits: updatedHabits }),
});
await refreshUserData(); // Refrescar datos
```

## 🎯 Modo de Transición

Puedes trabajar en modo **dual** durante la migración:

1. **Desarrollo**: Usa PostgreSQL (`NEXT_PUBLIC_USE_POSTGRES=true`)
2. **Producción**: Mantén Firestore hasta estar seguro
3. **Testing**: Cambia entre modos para comparar

## 📊 Comparación de Modos

| Característica | Firestore | PostgreSQL |
|----------------|-----------|------------|
| **Autenticación** | Firebase Auth | Firebase Auth |
| **Datos** | Firestore | PostgreSQL |
| **Tiempo real** | ✅ Sí (onSnapshot) | ⚠️ Polling manual |
| **Queries complejas** | ❌ Limitado | ✅ SQL completo |
| **Costos** | Por lectura/escritura | Servidor fijo |
| **Escalabilidad** | Auto | Manual |
| **Relaciones** | ❌ Difícil | ✅ Nativo |

## 🔐 Seguridad

### Firebase Auth (Ambos modos)
- ✅ Autenticación de usuarios
- ✅ Tokens JWT
- ✅ Gestión de sesiones

### PostgreSQL
- ✅ Row Level Security (RLS) configurado
- ✅ Validación de UID en API routes
- ✅ Conexiones encriptadas

## 🐛 Debugging

### Ver qué modo está activo

En el navegador (consola):
```javascript
// Deberías ver uno de estos:
"🔥 Usando Firestore para datos de usuario"
"🐘 Usando PostgreSQL para datos de usuario"
```

### Probar APIs directamente

```javascript
// En la consola del navegador
const user = firebase.auth().currentUser;
const token = await user.getIdToken();

fetch('/api/user', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'x-user-id': user.uid,
  }
}).then(r => r.json()).then(console.log);
```

## 📈 Ventajas de PostgreSQL

1. **Queries Complejas**: JOINs, agregaciones, subconsultas
2. **Estadísticas Avanzadas**: Vistas precalculadas
3. **Costos Predecibles**: No pagas por lectura
4. **Herramientas**: pgAdmin, DataGrip, DBeaver
5. **Backups**: Simples y confiables
6. **Integridad**: Constraints y transacciones ACID

## 🔄 Rollback

Si algo sale mal, simplemente cambia de vuelta:

```env
NEXT_PUBLIC_USE_POSTGRES=false
```

Y reinicia el servidor. Tus datos en Firestore seguirán intactos.

## ✨ Siguientes Mejoras

- [ ] Implementar WebSockets para updates en tiempo real
- [ ] Caché de datos con Redis
- [ ] API de GraphQL
- [ ] Dashboard de analytics
- [ ] Exportar datos a Excel/PDF

## 📞 Ayuda

Si necesitas ayuda con la migración:
1. Revisa los logs del servidor (`npm run dev`)
2. Revisa la consola del navegador
3. Ejecuta `npx tsx database/test-connection.ts`
4. Verifica que PostgreSQL esté corriendo
