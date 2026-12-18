import { Stack } from 'expo-router';
import { View } from 'react-native';

import { useAuth } from '@/features/auth/useAuth';

// Auth gate: signed-out readers only reach sign-in/sign-up; signed-in readers only the app.
export default function RootLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return <View testID="auth-splash" style={{ flex: 1 }} />;
  }

  const signedIn = user !== null;
  return (
    // The header pads itself for the iPhone status bar (the page draws under it) and gives
    // pushed screens a back button.
    <Stack>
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
