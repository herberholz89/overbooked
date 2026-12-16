import { onAuthStateChanged, type User } from 'firebase/auth';
import { useEffect, useState } from 'react';

import { ensureUserProfile } from '@/features/profile/userProfile';
import { auth, db } from '@/lib/firebase';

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

  useEffect(() => {
    let first = true;
    return onAuthStateChanged(auth, (user) => {
      // A session restored at launch: recreate the profile if an earlier sign-up never wrote it
      // (e.g. the connection dropped). Later sign-ins are handled by signIn/signUp themselves.
      if (first && user) {
        ensureUserProfile(db, user.uid, user.displayName ?? user.email ?? '').catch(() => {});
      }
      first = false;
      setState({ user, loading: false });
    });
  }, []);

  useEffect(() => {
    const listener = () => setVersion((v) => v + 1);
    refreshListeners.add(listener);
    return () => {
      refreshListeners.delete(listener);
    };
  }, []);

  return state;
}
