import { YoungSerif_400Regular } from '@expo-google-fonts/young-serif/400Regular';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform, View } from 'react-native';

import { useAuth } from '@/features/auth/useAuth';
import { SERIF } from '@/theme/fonts';
import { roomFor } from '@/theme/rooms';

// On the installed iPhone web app the page starts just below the status bar, where iOS
// softly blurs content; extra space above the header keeps its title clear of the blur.
// headerStatusBarHeight is passed through to the header on web but missing from the Stack's
// types, hence the cast. Native builds keep the real status bar inset.
const WEB_STATUS_BAR_GAP = 12;
const screenOptions = (Platform.OS === 'web' ? { headerStatusBarHeight: WEB_STATUS_BAR_GAP } : {}) as ComponentProps<
  typeof Stack
>['screenOptions'];

const { tokens } = roomFor();
const shelfHeader = {
  headerStyle: { backgroundColor: tokens.wall },
  headerTintColor: tokens.text,
  headerTitleStyle: { fontFamily: SERIF },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: tokens.wall },
};

// Auth gate: signed-out readers only reach sign-in/sign-up; signed-in readers only the app.
export default function RootLayout() {
  const { user, loading } = useAuth();
  const [fontsLoaded, fontError] = useFonts({ [SERIF]: YoungSerif_400Regular });

  // If the font can't load, the app carries on with system fonts.
  if (loading || (!fontsLoaded && !fontError)) {
    return <View testID="auth-splash" style={{ flex: 1 }} />;
  }

  const signedIn = user !== null;
  return (
    // The header gives pushed screens a back button.
    <Stack screenOptions={screenOptions}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="index" options={{ title: 'Overbooked', ...shelfHeader }} />
        <Stack.Screen name="add" options={{ title: 'Add a book', headerBackTitle: 'Back' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        <Stack.Screen name="sign-up" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
