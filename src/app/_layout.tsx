import { YoungSerif_400Regular } from '@expo-google-fonts/young-serif/400Regular';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import { useEffect, type ComponentProps } from 'react';
import { Platform, View, type ViewStyle } from 'react-native';

import { useAuth } from '@/features/auth/useAuth';
import { statusBarHeight, type DisplayWindow } from '@/lib/displayMode';
import { setPageBackground } from '@/lib/pageBackground';
import { SERIF } from '@/theme/fonts';
import { roomFor } from '@/theme/rooms';

// On the installed iPhone web app iOS softly blurs content just below the status bar; extra space above the header keeps its title clear of the blur.
// headerStatusBarHeight is passed through to the header on web but missing from the Stack's
// types, hence the cast. Native builds keep the real status bar inset.
const WEB_STATUS_BAR_GAP = 12;
const screenOptions = (Platform.OS === 'web' ? { headerStatusBarHeight: WEB_STATUS_BAR_GAP } : {}) as ComponentProps<
  typeof Stack
>['screenOptions'];

// navigator.standalone is iOS-only, so it's missing from the DOM types.
const webWindow = typeof window === 'undefined' ? undefined : (window as unknown as DisplayWindow);

// iOS blurs the area behind the clock and tints it with a fixed element it finds at the top of the
// page (at least 90% of the width, over 10px tall), or else with the page background. 'fixed' is
// web-only, so it's missing from the React Native types.
const clockStrip = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  zIndex: 1,
  pointerEvents: 'none',
} as unknown as ViewStyle;

/** React Navigation's light background, behind every screen but the shelf. */
const LIGHT = '#f2f2f2';
const { tokens } = roomFor();
const wallHeader = {
  headerStyle: { backgroundColor: tokens.wall },
  headerTintColor: tokens.text,
  headerTitleStyle: { fontFamily: SERIF },
  headerShadowVisible: false,
};

// Auth gate: signed-out readers only reach sign-in/sign-up; signed-in readers only the app.
export default function RootLayout() {
  const { user, loading } = useAuth();
  const [fontsLoaded, fontError] = useFonts({ [SERIF]: YoungSerif_400Regular });

  // iOS can end the page short of the bottom of the screen; match what's above the strip it leaves.
  const pathname = usePathname();
  const pageColor = loading || pathname === '/' ? tokens.wall : LIGHT;
  useEffect(() => setPageBackground(pageColor), [pageColor]);

  // If the font can't load, the app carries on with system fonts.
  if (loading || (!fontsLoaded && !fontError)) {
    return <View testID="auth-splash" style={{ flex: 1, backgroundColor: tokens.wall }} />;
  }

  const signedIn = user !== null;
  const clockHeight = statusBarHeight(webWindow);
  return (
    // The wall shows behind the clock on every screen; without it, iOS's white clock vanishes on light ones.
    <View
      testID="app-frame"
      style={{ flex: 1, paddingTop: clockHeight, backgroundColor: tokens.wall }}
    >
      {clockHeight > 0 && (
        <View testID="clock-strip" style={[clockStrip, { height: clockHeight, backgroundColor: tokens.wall }]} />
      )}
      {/* The header gives pushed screens a back button. */}
      <Stack screenOptions={screenOptions}>
        <Stack.Protected guard={signedIn}>
          {/* No title bar: the shelf speaks for itself. */}
          <Stack.Screen
            name="index"
            options={{ title: 'Overbooked', headerShown: false, contentStyle: { backgroundColor: tokens.wall } }}
          />
          <Stack.Screen name="add" options={{ title: 'Add a book', headerBackTitle: 'Back', ...wallHeader }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
          <Stack.Screen name="sign-up" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </View>
  );
}
