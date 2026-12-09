import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiDelete, apiGet, apiPatch, apiPost } from './api.js';

const AuthContext = createContext(null);

const EMPTY = {
  user: null,
  profile: null,
  allowance: null,
  voice: null,
  loading: true,
  error: null,
};

export function AuthProvider({ children }) {
  const [state, setState] = useState(EMPTY);

  const load = useCallback(async () => {
    try {
      const data = await apiGet('/auth/me');
      setState({
        user: data.user,
        profile: data.profile,
        allowance: data.allowance,
        voice: data.voice,
        loading: false,
        error: null,
      });
      return data;
    } catch (error) {
      if (error.status === 401) {
        setState({ ...EMPTY, loading: false });
        return null;
      }
      setState((prev) => ({ ...prev, loading: false, error: error.message }));
      return null;
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const signIn = useCallback(
    async (email, password) => {
      const data = await apiPost('/auth/login', { email, password });
      await load();
      return data;
    },
    [load],
  );

  const signUp = useCallback(
    async (payload) => {
      const data = await apiPost('/auth/register', payload);
      await load();
      return data;
    },
    [load],
  );

  const signOut = useCallback(async () => {
    try {
      await apiPost('/auth/logout', {});
    } finally {
      setState({ ...EMPTY, loading: false });
    }
  }, []);

  const saveProfile = useCallback(
    async (patch) => {
      const data = await apiPatch('/profile', patch);
      setState((prev) => ({ ...prev, user: data.user ?? prev.user, profile: data.profile ?? prev.profile }));
      return data;
    },
    [],
  );

  const finishOnboarding = useCallback(
    async (payload) => {
      const data = await apiPost('/onboarding', payload);
      setState((prev) => ({ ...prev, user: data.user ?? prev.user, profile: data.profile ?? prev.profile, voice: data.voice ?? prev.voice }));
      await load();
      return data;
    },
    [load],
  );

  const deleteAccount = useCallback(async () => {
    await apiDelete('/account');
    setState({ ...EMPTY, loading: false });
  }, []);

  const refreshAllowance = useCallback(async () => {
    try {
      const data = await apiGet('/voice/config');
      setState((prev) => ({ ...prev, allowance: data.allowance, voice: data.voice }));
      return data;
    } catch {
      return null;
    }
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      ready: !state.loading,
      authenticated: Boolean(state.user),
      onboarded: Boolean(state.profile?.onboardedAt),
      load,
      signIn,
      signUp,
      signOut,
      saveProfile,
      finishOnboarding,
      deleteAccount,
      refreshAllowance,
      refreshSession: load,
    }),
    [state, load, signIn, signUp, signOut, saveProfile, finishOnboarding, deleteAccount, refreshAllowance],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
