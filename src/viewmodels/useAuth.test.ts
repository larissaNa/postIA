import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAuth, useAuthStore } from './useAuth';
import type { Session } from '../models/types';

vi.mock('../services/auth/auth.service', () => {
  const mockOnAuthStateChange = vi.fn(() => vi.fn());
  return {
    authService: {
      signIn: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
      resetPassword: vi.fn(),
      onAuthStateChange: mockOnAuthStateChange,
    },
  };
});

import { authService } from '../services/auth/auth.service';

const mockedAuthService = vi.mocked(authService);

describe('useAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({ user: null, isLoading: true, error: null });
  });

  describe('initial state', () => {
    it('should start with user null and isLoading true', () => {
      const { result } = renderHook(() => useAuth());

      expect(result.current.user).toBeNull();
      expect(result.current.isLoading).toBe(true);
      expect(result.current.error).toBeNull();
    });
  });

  describe('onAuthStateChange subscription', () => {
    it('should subscribe to auth state changes on mount', () => {
      renderHook(() => useAuth());

      expect(mockedAuthService.onAuthStateChange).toHaveBeenCalledTimes(1);
      expect(mockedAuthService.onAuthStateChange).toHaveBeenCalledWith(expect.any(Function));
    });

    it('should set user when session is received', () => {
      let authCallback: (session: Session | null) => void = () => {};
      mockedAuthService.onAuthStateChange.mockImplementation((cb) => {
        authCallback = cb;
        return vi.fn();
      });

      const { result } = renderHook(() => useAuth());

      act(() => {
        authCallback({
          accessToken: 'token',
          refreshToken: 'refresh',
          user: { id: 'user-1', email: 'test@example.com' },
          expiresAt: 9999,
        });
      });

      expect(result.current.user).toEqual({ id: 'user-1', email: 'test@example.com' });
      expect(result.current.isLoading).toBe(false);
    });

    it('should set user to null when session is null', () => {
      let authCallback: (session: Session | null) => void = () => {};
      mockedAuthService.onAuthStateChange.mockImplementation((cb) => {
        authCallback = cb;
        return vi.fn();
      });

      const { result } = renderHook(() => useAuth());

      act(() => {
        authCallback(null);
      });

      expect(result.current.user).toBeNull();
      expect(result.current.isLoading).toBe(false);
    });

    it('should unsubscribe on unmount', () => {
      const unsubscribe = vi.fn();
      mockedAuthService.onAuthStateChange.mockReturnValue(unsubscribe);

      const { unmount } = renderHook(() => useAuth());
      unmount();

      expect(unsubscribe).toHaveBeenCalledTimes(1);
    });
  });

  describe('signIn', () => {
    it('should set user on successful sign in', async () => {
      mockedAuthService.signIn.mockResolvedValue({
        user: { id: 'user-1', email: 'test@example.com' },
        error: null,
      });

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signIn('test@example.com', 'Password1');
      });

      expect(result.current.user).toEqual({ id: 'user-1', email: 'test@example.com' });
      expect(result.current.error).toBeNull();
      expect(result.current.isLoading).toBe(false);
    });

    it('should set error on failed sign in', async () => {
      mockedAuthService.signIn.mockResolvedValue({
        user: null,
        error: 'Email ou senha incorretos',
      });

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signIn('test@example.com', 'wrong');
      });

      expect(result.current.user).toBeNull();
      expect(result.current.error).toBe('Email ou senha incorretos');
      expect(result.current.isLoading).toBe(false);
    });

    it('should clear previous error before new sign in attempt', async () => {
      useAuthStore.setState({ error: 'Previous error' });

      mockedAuthService.signIn.mockResolvedValue({
        user: { id: 'user-1', email: 'test@example.com' },
        error: null,
      });

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signIn('test@example.com', 'Password1');
      });

      expect(result.current.error).toBeNull();
    });

    it('should set generic error on exception', async () => {
      mockedAuthService.signIn.mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signIn('test@example.com', 'Password1');
      });

      expect(result.current.error).toBe('Email ou senha incorretos');
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('signUp', () => {
    it('should set user on successful sign up', async () => {
      mockedAuthService.signUp.mockResolvedValue({
        user: { id: 'user-2', email: 'new@example.com' },
        error: null,
      });

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signUp('new@example.com', 'Password1');
      });

      expect(result.current.user).toEqual({ id: 'user-2', email: 'new@example.com' });
      expect(result.current.error).toBeNull();
    });

    it('should set error on failed sign up', async () => {
      mockedAuthService.signUp.mockResolvedValue({
        user: null,
        error: 'Senha deve ter pelo menos 8 caracteres',
      });

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signUp('new@example.com', 'short');
      });

      expect(result.current.error).toBe('Senha deve ter pelo menos 8 caracteres');
    });

    it('should set generic error on exception', async () => {
      mockedAuthService.signUp.mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signUp('new@example.com', 'Password1');
      });

      expect(result.current.error).toBe('Email ou senha incorretos');
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('signOut', () => {
    it('should clear user on successful sign out', async () => {
      useAuthStore.setState({ user: { id: 'user-1', email: 'test@example.com' } });
      mockedAuthService.signOut.mockResolvedValue(undefined);

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signOut();
      });

      expect(result.current.user).toBeNull();
      expect(result.current.error).toBeNull();
    });

    it('should set error on sign out failure', async () => {
      useAuthStore.setState({ user: { id: 'user-1', email: 'test@example.com' } });
      mockedAuthService.signOut.mockRejectedValue(new Error('Erro ao encerrar sessão'));

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signOut();
      });

      expect(result.current.error).toBe('Erro ao encerrar sessão');
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('resetPassword', () => {
    it('should complete without error on success', async () => {
      mockedAuthService.resetPassword.mockResolvedValue(undefined);

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.resetPassword('test@example.com');
      });

      expect(result.current.error).toBeNull();
      expect(result.current.isLoading).toBe(false);
    });

    it('should not reveal error even on failure (security)', async () => {
      mockedAuthService.resetPassword.mockRejectedValue(new Error('User not found'));

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.resetPassword('nonexistent@example.com');
      });

      // Should NOT set any error - never reveal if email exists
      expect(result.current.error).toBeNull();
      expect(result.current.isLoading).toBe(false);
    });

    it('should clear previous error before reset', async () => {
      useAuthStore.setState({ error: 'Previous error' });
      mockedAuthService.resetPassword.mockResolvedValue(undefined);

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.resetPassword('test@example.com');
      });

      expect(result.current.error).toBeNull();
    });
  });
});
