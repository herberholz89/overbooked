import { Stack } from 'expo-router';

import { AddBookDraftProvider } from '@/features/books/AddBookDraft';
import { wallHeader, webHeaderGap } from '@/theme/headers';

// The search page is always underneath, so back from a later page returns to it as it was left.
export const unstable_settings = { anchor: 'index' };

export default function AddLayout() {
  return (
    <AddBookDraftProvider>
      <Stack screenOptions={{ ...webHeaderGap, ...wallHeader, headerBackTitle: 'Back' }}>
        <Stack.Screen name="index" options={{ title: 'Add a book' }} />
        <Stack.Screen name="confirm" options={{ title: 'Add to shelf' }} />
        <Stack.Screen name="swap" options={{ title: 'Already reading' }} />
      </Stack>
    </AddBookDraftProvider>
  );
}
