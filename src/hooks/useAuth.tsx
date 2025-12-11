import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import type { User } from '@/lib/firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  logOut: () => Promise<void>;
  error: string | null;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [firebaseModule, setFirebaseModule] = useState<typeof import('@/lib/firebase') | null>(null);

  useEffect(() => {
    // Dynamic import of Firebase module
    import('@/lib/firebase').then(async (module) => {
      setFirebaseModule(module);
      
      // Check for redirect result (Google sign-in redirect flow)
      try {
        const result = await module.checkRedirectResult();
        if (result?.user) {
          setUser(result.user);
        }
      } catch (err) {
        console.error('Redirect result error:', err);
      }
      
      const unsubscribe = module.onAuthChange((user) => {
        setUser(user);
        setLoading(false);
      });
      return unsubscribe;
    });
  }, []);

  const handleSignInWithGoogle = async () => {
    if (!firebaseModule) return;
    try {
      setError(null);
      await firebaseModule.signInWithGoogle();
    } catch (err: unknown) {
      const errorCode = (err as { code?: string })?.code || '';
      const errorMessage = getGoogleErrorMessage(errorCode, err);
      setError(errorMessage);
      throw err;
    }
  };

  const handleSignInWithEmail = async (email: string, password: string) => {
    if (!firebaseModule) return;
    try {
      setError(null);
      await firebaseModule.signInWithEmail(email, password);
    } catch (err: unknown) {
      const errorCode = (err as { code?: string })?.code || '';
      const errorMessage = getErrorMessage(errorCode);
      setError(errorMessage);
      throw err;
    }
  };

  const handleSignUpWithEmail = async (email: string, password: string) => {
    if (!firebaseModule) return;
    try {
      setError(null);
      await firebaseModule.signUpWithEmail(email, password);
    } catch (err: unknown) {
      const errorCode = (err as { code?: string })?.code || '';
      const errorMessage = getErrorMessage(errorCode);
      setError(errorMessage);
      throw err;
    }
  };

  const handleLogOut = async () => {
    if (!firebaseModule) return;
    try {
      await firebaseModule.logOut();
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to log out';
      setError(errorMessage);
      throw err;
    }
  };

  const clearError = () => setError(null);

  const value = {
    user,
    loading,
    signInWithGoogle: handleSignInWithGoogle,
    signInWithEmail: handleSignInWithEmail,
    signUpWithEmail: handleSignUpWithEmail,
    logOut: handleLogOut,
    error,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

function getErrorMessage(errorCode: string): string {
  switch (errorCode) {
    case 'auth/email-already-in-use':
      return 'This email is already registered. Please sign in instead.';
    case 'auth/invalid-email':
      return 'Invalid email address format.';
    case 'auth/operation-not-allowed':
      return 'Email/password accounts are not enabled.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
      return 'No account found with this email.';
    case 'auth/wrong-password':
      return 'Incorrect password.';
    case 'auth/invalid-credential':
      return 'Invalid email or password.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please try again later.';
    default:
      return 'An error occurred. Please try again.';
  }
}

function getGoogleErrorMessage(errorCode: string, err: unknown): string {
  switch (errorCode) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed. Please try again.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked. Please allow popups for this site.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled. Please try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Google Sign-in. Please add it in Firebase Console under Authentication > Settings > Authorized domains.';
    case 'auth/operation-not-allowed':
      return 'Google Sign-in is not enabled. Please enable it in Firebase Console.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your connection and try again.';
    default:
      return err instanceof Error ? err.message : 'Failed to sign in with Google. Please try again.';
  }
}
