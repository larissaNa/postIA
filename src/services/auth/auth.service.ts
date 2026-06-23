import { supabase } from '../../lib/supabase';
import { captureError } from '../../lib/sentry';
import type { IAuthService } from '../../models/interfaces/auth-service.interface';
import type { AuthResult, Session, Unsubscribe } from '../../models/types';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

const GENERIC_AUTH_ERROR = 'Email ou senha incorretos';

function validatePassword(password: string): string | null {
  if (password.length < 8) {
    return 'Senha deve ter pelo menos 8 caracteres';
  }
  if (!PASSWORD_REGEX.test(password)) {
    return 'Senha deve conter ao menos uma letra maiúscula, uma minúscula e um dígito';
  }
  return null;
}

function mapSession(supabaseSession: {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  user: { id: string; email?: string; role?: string };
}): Session {
  return {
    accessToken: supabaseSession.access_token,
    refreshToken: supabaseSession.refresh_token,
    user: {
      id: supabaseSession.user.id,
      email: supabaseSession.user.email ?? '',
    },
    expiresAt: supabaseSession.expires_at ?? 0,
  };
}

export class AuthService implements IAuthService {
  async signIn(email: string, password: string): Promise<AuthResult> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        captureError(new Error(error.message), {
          operationType: 'auth.signIn',
        });

        return {
          user: null,
          error: GENERIC_AUTH_ERROR,
        };
      }

      return {
        user: {
          id: data.user.id,
          email: data.user.email ?? '',
        },
        error: null,
      };
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      captureError(error, { operationType: 'auth.signIn' });

      return {
        user: null,
        error: GENERIC_AUTH_ERROR,
      };
    }
  }

  async signUp(email: string, password: string): Promise<AuthResult> {
    const passwordError = validatePassword(password);
    if (passwordError) {
      return {
        user: null,
        error: passwordError,
      };
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) {
        captureError(new Error(error.message), {
          operationType: 'auth.signUp',
        });

        return {
          user: null,
          error: GENERIC_AUTH_ERROR,
        };
      }

      return {
        user: data.user
          ? {
              id: data.user.id,
              email: data.user.email ?? '',
            }
          : null,
        error: null,
      };
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      captureError(error, { operationType: 'auth.signUp' });

      return {
        user: null,
        error: GENERIC_AUTH_ERROR,
      };
    }
  }

  async signOut(): Promise<void> {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        captureError(new Error(error.message), {
          operationType: 'auth.signOut',
        });
        throw new Error('Erro ao encerrar sessão');
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      captureError(error, { operationType: 'auth.signOut' });
      throw error;
    }
  }

  async resetPassword(email: string): Promise<void> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);

      if (error) {
        // Log to Sentry but do NOT expose error to user (req 1.8)
        captureError(new Error(error.message), {
          operationType: 'auth.resetPassword',
        });
      }

      // Always resolve successfully regardless of whether email exists (req 1.8)
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      captureError(error, { operationType: 'auth.resetPassword' });

      // Swallow error - always present same response to user (req 1.8)
    }
  }

  async getSession(): Promise<Session | null> {
    try {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        captureError(new Error(error.message), {
          operationType: 'auth.getSession',
        });
        return null;
      }

      if (!data.session) {
        return null;
      }

      return mapSession(data.session);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      captureError(error, { operationType: 'auth.getSession' });
      return null;
    }
  }

  onAuthStateChange(callback: (session: Session | null) => void): Unsubscribe {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        callback(mapSession(session));
      } else {
        callback(null);
      }
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }
}

export const authService = new AuthService();
