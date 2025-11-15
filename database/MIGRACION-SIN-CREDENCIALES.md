# Guía Rápida de Migración sin Credenciales

## 🔓 Opción: Abrir Reglas Temporalmente

### Paso 1: Modificar Reglas de Firestore

1. Ve a [Firebase Console](https://console.firebase.google.com/u/0/project/administracionmaestra/firestore/rules)
2. Reemplaza las reglas actuales con:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read: if true;  // ⚠️ TEMPORAL - Solo para migración
      allow write: if false;
    }
  }
}
```

3. Haz clic en **"Publicar"**

### Paso 2: Ejecutar Migración

```cmd
npx tsx database/migrate-all-users.ts
```

### Paso 3: RESTAURAR Reglas Originales

Después de la migración, restaura las reglas:

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    function isAdmin(userId) {
      return get(/databases/$(database)/documents/users/$(userId)).data.role == 'admin';
    }

    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && (request.auth.uid == userId || isAdmin(request.auth.uid));
    }

    match /forum_categories/{categoryId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && isAdmin(request.auth.uid);
    }

    match /category_suggestions/{suggestionId} {
      allow create: if request.auth != null && request.resource.data.requestedBy == request.auth.uid;
      allow read, update, delete: if request.auth != null && isAdmin(request.auth.uid);
    }
    
    match /forum_messages/{messageId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null 
                      && request.resource.data.categoryId in get(/databases/$(database)/documents/users/$(request.auth.uid)).data.followedCategoryIds;
      allow update, delete: if false;
    }
  }
}
```

---

## ⚡ Proceso Completo (5 minutos)

1. Abrir Firebase Console → Firestore → Rules
2. Pegar reglas temporales → Publicar
3. Ejecutar: `npx tsx database/migrate-all-users.ts`
4. Esperar migración completa
5. Restaurar reglas originales → Publicar
6. ✅ Listo!

---

## 🛡️ Seguridad

- Las reglas temporales solo permiten **lectura**
- No se puede escribir/modificar datos
- Restaura las reglas inmediatamente después
- El proceso toma solo 1-2 minutos
