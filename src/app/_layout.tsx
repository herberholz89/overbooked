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
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="add" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up" />
      </Stack.Protected>
    </Stack>
  );
}
