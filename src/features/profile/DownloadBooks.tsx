import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { TextButton } from '@/features/auth/formParts';
import { db } from '@/lib/firebase';
import { isOffline } from '@/lib/network';
import { canSaveFiles, saveFile } from '@/lib/saveFile';
import { roomFor } from '@/theme/rooms';

import { backupFileName, readBackup } from './backup';

const { tokens } = roomFor();

type State =
  | { step: 'start'; message?: string }
  | { step: 'reading' }
  | { step: 'ready'; name: string; text: string; message?: string };

/** How long a read may take. On a stalled connection Firestore waits as long as the stall lasts. */
export const READ_LIMIT_MS = 15_000;

const START: State = { step: 'start' };

/**
 * Saves the reader's whole library to a file, in two taps: one gets the books, the next saves them.
 * Safari only opens the share sheet straight from a tap, so it can't wait for the books first.
 */
export function DownloadBooks({ uid }: { uid: string }) {
  const [state, setState] = useState<State>(START);
  // Goes up when the reader leaves, so anything still running then is ignored.
  const visit = useRef(0);

  // Books may change on another screen, so a file prepared before leaving isn't offered after.
  useFocusEffect(
    useCallback(
      () => () => {
        visit.current += 1;
        setState(START);
      },
      [],
    ),
  );

  /** Sets the state unless the reader has left by then. */
  function showWhileHere() {
    const started = visit.current;
    return (next: State) => {
      if (visit.current === started) setState(next);
    };
  }

  async function getBooks() {
    if (isOffline()) {
      setState({ step: 'start', message: 'Downloading needs a connection.' });
      return;
    }
    const show = showWhileHere();
    setState({ step: 'reading' });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const limit = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Took too long')), READ_LIMIT_MS);
    });
    try {
      const now = new Date();
      const backup = await Promise.race([readBackup(db, uid, now), limit]);
      show({ step: 'ready', name: backupFileName(now), text: JSON.stringify(backup, null, 2) });
    } catch (e) {
      console.error('Reading the books to download failed', e);
      show({ step: 'start', message: "Couldn't get your books. Try again in a moment." });
    } finally {
      clearTimeout(timer);
    }
  }

  async function save(name: string, text: string) {
    const show = showWhileHere();
    try {
      const result = await saveFile(name, text);
      show(result === 'done' ? START : { step: 'ready', name, text });
    } catch (e) {
      console.error('Saving the file failed', e);
      show({ step: 'ready', name, text, message: "Couldn't save the file. Try again." });
    }
  }

  if (!canSaveFiles()) return null;
  return (
    <View>
      {state.step === 'start' && (
        <TextButton title="Download my books" onPress={() => void getBooks()} color={tokens.text} />
      )}
      {state.step === 'reading' && <Text style={styles.reading}>Getting your books…</Text>}
      {state.step === 'ready' && (
        <TextButton title="Save the file" onPress={() => void save(state.name, state.text)} color={tokens.text} />
      )}
      <Text style={styles.small}>Saves a copy of your books, shelves and decorations to a file.</Text>
      {state.step !== 'reading' && state.message && <Text style={styles.message}>{state.message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  // Takes the same room as the button it stands in for.
  reading: { paddingVertical: 8, fontSize: 15, color: tokens.text },
  small: { fontSize: 12, color: tokens.textMuted },
  message: { fontSize: 15, color: tokens.text, marginTop: 8 },
});
