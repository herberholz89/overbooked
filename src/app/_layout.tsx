import { Stack } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform, View } from 'react-native';

import { useAuth } from '@/features/auth/useAuth';

// On the installed iPhone web app the page starts just below the status bar, where iOS
// softly blurs content; extra space above the header keeps its title clear of the blur.
// headerStatusBarHeight is passed through to the header on web but missing from the Stack's
// types, hence the cast. Native builds keep the real status bar inset.
const WEB_STATUS_BAR_GAP = 12;
const screenOptions = (Platform.OS === 'web' ? { headerStatusBarHeight: WEB_STATUS_BAR_GAP } : {}) as ComponentProps<
  typeof Stack
>['screenOptions'];

// Auth gate: signed-out readers only reach sign-in/sign-up; signed-in readers only the app.
export default function RootLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return <View testID="auth-splash" style={{ flex: 1 }} />;
  }

  const signedIn = user !== null;
  return (
    // The header gives pushed screens a back button.
    <Stack screenOptions={screenOptions}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="index" options={{ title: 'Overbooked' }} />
        <Stack.Screen name="add" options={{ title: 'Add a book', headerBackTitle: 'Back' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        <Stack.Screen name="sign-up" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
