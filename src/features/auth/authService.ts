import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';

import { refreshAuthUser } from '@/features/auth/useAuth';
import { ensureUserProfile } from '@/features/profile/userProfile';
import { auth, db } from '@/lib/firebase';

export async function signUp(email: string, password: string, displayName: string): Promise<User> {
  const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(user, { displayName });
  refreshAuthUser();
  await ensureUserProfile(db, user.uid, displayName);
  return user;
}

export async function signIn(email: string, password: string): Promise<User> {
  const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
  // Recreates the profile if sign-up never managed to write it; a failure here must not block sign-in.
  void ensureUserProfile(db, user.uid, user.displayName ?? user.email ?? '').catch(() => {});
  return user;
}

export function signOutUser(): Promise<void> {
  return signOut(auth);
}

export function sendReset(email: string): Promise<void> {
  return sendPasswordResetEmail(auth, email.trim());
}
