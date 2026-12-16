import { onAuthStateChanged, type User } from 'firebase/auth';
import { useEffect, useState } from 'react';

import { auth } from '@/lib/firebase';

const refreshListeners = new Set<() => void>();

/**
 * Re-renders every useAuth() caller. Call after changing the current user in place
 * (e.g. updateProfile), which Firebase doesn't report as an auth state change.
 */
export function refreshAuthUser(): void {
  refreshListeners.forEach((listener) => listener());
}

export function useAuth(): { user: User | null; loading: boolean } {
  const [state, setState] = useState<{ user: User | null; loading: boolean }>({
    user: null,
    loading: true,
  });
  const [, setVersion] = useState(0);

  useEffect(() => onAuthStateChanged(auth, (user) => setState({ user, loading: false })), []);

  useEffect(() => {
    const listener = () => setVersion((v) => v + 1);
    refreshListeners.add(listener);
    return () => {
      refreshListeners.delete(listener);
    };
  }, []);

  return state;
}
