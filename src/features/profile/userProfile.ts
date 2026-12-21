import { doc, onSnapshot, runTransaction, type Firestore, type Unsubscribe } from 'firebase/firestore';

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

/** The reader's stored unlocks, live; [] while there's no profile or no list yet. */
export function subscribeUnlocks(db: Firestore, uid: string, onUnlocks: (ids: string[]) => void): Unsubscribe {
  return onSnapshot(doc(db, 'users', uid), (snap) => {
    const unlocks: unknown = snap.data()?.unlocks;
    onUnlocks(Array.isArray(unlocks) ? unlocks.filter((id): id is string => typeof id === 'string') : []);
  });
}
