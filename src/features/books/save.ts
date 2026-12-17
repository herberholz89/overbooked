/** Start a write without waiting for the server: Firestore shows it at once (offline too) and syncs later. */
export function save(op: Promise<void>): void {
  void op.catch((e) => console.error('Saving the book failed', e));
}
