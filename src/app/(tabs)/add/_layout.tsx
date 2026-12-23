import { Stack, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { AddBookDraftProvider, useAddBookDraft } from '@/features/books/AddBookDraft';
import { wallHeader, webHeaderGap } from '@/theme/headers';
import { roomFor } from '@/theme/rooms';

const { tokens } = roomFor();

// The search page is always underneath, so back from a later page returns to it as it was left.
export const unstable_settings = { anchor: 'index' };

/** Clears the search and any half-added book when the reader switches to another footer screen. */
function StartFreshOnLeave() {
  const { startFresh } = useAddBookDraft();
  useFocusEffect(useCallback(() => startFresh, [startFresh]));
  return null;
}

export default function AddLayout() {
  return (
    <AddBookDraftProvider>
      <StartFreshOnLeave />
      <Stack
        screenOptions={{ ...webHeaderGap, ...wallHeader, headerBackTitle: 'Back', contentStyle: { backgroundColor: tokens.wall } }}
      >
        <Stack.Screen name="index" options={{ title: 'Add a book' }} />
        <Stack.Screen name="confirm" options={{ title: 'Add to shelf' }} />
        <Stack.Screen name="swap" options={{ title: 'Already reading' }} />
      </Stack>
    </AddBookDraftProvider>
  );
}
