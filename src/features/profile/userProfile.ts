import { doc, runTransaction, type Firestore } from 'firebase/firestore';

export type UserProfile = {
  displayName: string;
  totalXp: number;
  level: number;
  unlocks: string[];
};

/** Creates users/{uid} with starting values, leaving an existing profile untouched. */
export async function ensureUserProfile(db: Firestore, uid: string, displayName: string): Promise<void> {
  const ref = doc(db, 'users', uid);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (snap.exists()) return;
    const profile: UserProfile = { displayName, totalXp: 0, level: 1, unlocks: [] };
    tx.set(ref, profile);
  });
}
