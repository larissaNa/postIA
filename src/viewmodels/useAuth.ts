import { useEffect } from 'react';
import { create } from 'zustand';
import { authService } from '../services/auth/auth.service';
import type { User } from '../models/types';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  setUser: (user: User | null) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  error: null,
  setUser: (user) => set({ user }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
}));

export function useAuth() {
  const { user, isLoading, error, setUser, setLoading, setError } = useAuthStore();

  useEffect(() => {
    const unsubscribe = authService.onAuthStateChange((session) => {
      if (session) {
        setUser({ id: session.user.id, email: session.user.email });
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, [setUser, setLoading]);

  const signIn = async (email: string, password: string): Promise<void> => {
    setError(null);
    setLoading(true);
    try {
      const result = await authService.signIn(email, password);
      if (result.error) {
        setError(result.error);
      } else if (result.user) {
        setUser(result.user);
      }
    } catch {
      setError('Email ou senha incorretos');
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string): Promise<void> => {
    setError(null);
    setLoading(true);
    try {
      const result = await authService.signUp(email, password);
      if (result.error) {
        setError(result.error);
      } else if (result.user) {
        setUser(result.user);
      }
    } catch {
      setError('Email ou senha incorretos');
    } finally {
      setLoading(false);
    }
  };

  const signOut = async (): Promise<void> => {
    setError(null);
    setLoading(true);
    try {
      await authService.signOut();
      setUser(null);
    } catch {
      setError('Erro ao encerrar sessão');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (email: string): Promise<void> => {
    setError(null);
    setLoading(true);
    try {
      await authService.resetPassword(email);
    } catch {
      // Never reveal if email exists - always succeed silently
    } finally {
      setLoading(false);
    }
  };

  return {
    user,
    isLoading,
    error,
    signIn,
    signUp,
    signOut,
    resetPassword,
  };
}
