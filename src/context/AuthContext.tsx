import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  auth, 
  onAuthStateChanged, 
  signInWithPopup, 
  googleProvider, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile, 
  signOut as fbSignOut, 
  signInAnonymously,
  isFirebaseReady,
  User
} from '../config/firebase';
import { UserProfile } from '../types';

interface AuthContextType {
  user: UserProfile | null;
  fbUser: User | null;
  isCloud: boolean;
  loading: boolean;
  authError: string | null;
  setAuthError: (err: string | null) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, pass: string) => Promise<void>;
  signInGuest: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const stored = localStorage.getItem('astrolingo_local_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [isCloud, setIsCloud] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseReady() || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setFbUser(u);
      if (u) {
        setIsCloud(true);
        setUser({
          uid: u.uid,
          displayName: u.displayName || u.email?.split('@')[0] || 'Astronauta',
          email: u.email,
          photoURL: u.photoURL,
          isAnonymous: u.isAnonymous,
          providerId: u.providerData[0]?.providerId || (u.isAnonymous ? 'guest' : 'password')
        });
      } else {
        setIsCloud(false);
        try {
          const local = localStorage.getItem('astrolingo_local_user');
          if (local) setUser(JSON.parse(local));
          else setUser({ uid: 'guest', displayName: 'Invitado', email: null, photoURL: null, isAnonymous: true, providerId: 'guest' });
        } catch {
          setUser({ uid: 'guest', displayName: 'Invitado', email: null, photoURL: null, isAnonymous: true, providerId: 'guest' });
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    if (!isFirebaseReady() || !auth) {
      throw new Error("Firebase no está configurado. Configura tu API Key en el menú de Perfil.");
    }
    try {
      const res = await signInWithPopup(auth, googleProvider);
      if (res.user) {
        setIsCloud(true);
      }
    } catch (err: any) {
      console.error("Google Auth Error:", err);
      const msg = err.code === 'auth/popup-closed-by-user' ? 'Cancelado por el usuario.' : err.message || 'Error al conectar con Google.';
      setAuthError(msg);
      throw err;
    }
  };

  const signInWithEmail = async (email: string, pass: string) => {
    setAuthError(null);
    if (!isFirebaseReady() || !auth) {
      throw new Error("Firebase no está activo en este momento.");
    }
    try {
      await signInWithEmailAndPassword(auth, email, pass);
      setIsCloud(true);
    } catch (err: any) {
      const MAP: Record<string, string> = {
        'auth/invalid-credential': 'Email o contraseña incorrectos.',
        'auth/user-not-found': 'No existe cuenta con este correo.',
        'auth/wrong-password': 'Contraseña incorrecta.',
        'auth/invalid-email': 'Formato de email no válido.'
      };
      const msg = MAP[err.code] || err.message || 'Error al iniciar sesión.';
      setAuthError(msg);
      throw err;
    }
  };

  const signUpWithEmail = async (name: string, email: string, pass: string) => {
    setAuthError(null);
    if (isFirebaseReady() && auth) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        await updateProfile(cred.user, { displayName: name });
        setIsCloud(true);
      } catch (err: any) {
        const MAP: Record<string, string> = {
          'auth/email-already-in-use': 'Este correo ya está registrado.',
          'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
          'auth/invalid-email': 'Email no válido.'
        };
        const msg = MAP[err.code] || err.message || 'Error al crear la cuenta.';
        setAuthError(msg);
        throw err;
      }
    } else {
      // Local fallback account
      const localUser: UserProfile = {
        uid: 'local_' + Date.now(),
        displayName: name,
        email,
        photoURL: null,
        isAnonymous: false,
        providerId: 'local'
      };
      setUser(localUser);
      localStorage.setItem('astrolingo_local_user', JSON.stringify(localUser));
      setIsCloud(false);
    }
  };

  const signInGuest = async () => {
    setAuthError(null);
    if (isFirebaseReady() && auth) {
      try {
        await signInAnonymously(auth);
        setIsCloud(true);
        return;
      } catch (e) {
        console.warn("Guest sign in error", e);
      }
    }
    const guestUser: UserProfile = {
      uid: 'guest',
      displayName: 'Invitado',
      email: null,
      photoURL: null,
      isAnonymous: true,
      providerId: 'guest'
    };
    setUser(guestUser);
    localStorage.setItem('astrolingo_local_user', JSON.stringify(guestUser));
    setIsCloud(false);
  };

  const signOut = async () => {
    setAuthError(null);
    if (auth && isCloud) {
      await fbSignOut(auth);
    }
    const guestUser: UserProfile = {
      uid: 'guest',
      displayName: 'Invitado',
      email: null,
      photoURL: null,
      isAnonymous: true,
      providerId: 'guest'
    };
    setUser(guestUser);
    localStorage.setItem('astrolingo_local_user', JSON.stringify(guestUser));
    setIsCloud(false);
  };

  return (
    <AuthContext.Provider value={{
      user,
      fbUser,
      isCloud,
      loading,
      authError,
      setAuthError,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      signInGuest,
      signOut
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return context;
};
