
'use client';

import { useState } from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { doc, setDoc, getDoc } from 'firebase/firestore';

const GoogleIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
    <path fill="#FF3D00" d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
    <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.19 5.238C42.021 35.596 44 30.023 44 24c0-1.341-.138-2.65-.389-3.917z" />
  </svg>
);

type GoogleSignInButtonProps = {
  setError: (error: string | null) => void;
};

export function GoogleSignInButton({ setError }: GoogleSignInButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      // Crear usuario en Firestore (si no existe)
      const userRef = doc(db, "users", user.uid);
      const docSnap = await getDoc(userRef);

      if (!docSnap.exists()) {
        await setDoc(userRef, {
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
          theme: 'light',
          xp: 0,
          habits: [],
          role: 'user',
        });
      }
      
      // Si está en modo PostgreSQL, crear usuario también allí
      if (process.env.NEXT_PUBLIC_USE_POSTGRES === 'true') {
        try {
          const token = await user.getIdToken();
          await fetch('/api/user/create', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
              'x-user-id': user.uid,
            },
            body: JSON.stringify({
              uid: user.uid,
              displayName: user.displayName || 'Usuario',
              email: user.email,
              theme: 'light',
              role: 'user',
            }),
          });
          console.log('✓ Usuario creado en PostgreSQL via Google Sign-In');
        } catch (pgError) {
          console.log('Usuario ya existe en PostgreSQL o error:', pgError);
        }
      }
      
    } catch (error: any) {
      if (error.code !== 'auth/popup-closed-by-user') {
        setError('Error al iniciar sesión con Google. Inténtalo de nuevo.');
        console.error("Google Sign-In Error:", error);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant="outline" className="w-full" onClick={handleSignIn} disabled={loading}>
      {loading ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <GoogleIcon />
      )}
      <span className="ml-2">Continuar con Google</span>
    </Button>
  );
}
