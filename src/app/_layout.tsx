import { YoungSerif_400Regular } from '@expo-google-fonts/young-serif/400Regular';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { BrandMark } from '@/components/BrandMark';
import { useAuth } from '@/features/auth/useAuth';
import { BooksProvider } from '@/features/books/BooksProvider';
import { RewardsProvider } from '@/features/rewards/RewardsProvider';
import { ShelfYearProvider } from '@/features/shelf/ShelfYear';
import { useReloadOnUpdate } from '@/lib/appUpdate';
import { statusBarHeight, type DisplayWindow } from '@/lib/displayMode';
import { SERIF } from '@/theme/fonts';
import { wallHeader, webHeaderGap } from '@/theme/headers';
import { roomFor } from '@/theme/rooms';

// navigator.standalone is iOS-only, so it's missing from the DOM types.
const webWindow = typeof window === 'undefined' ? undefined : (window as unknown as DisplayWindow);

const { tokens } = roomFor();

// Auth gate: signed-out readers only reach sign-in/sign-up; signed-in readers only the app.
export default function RootLayout() {
  const { user, loading } = useAuth();
  const [fontsLoaded, fontError] = useFonts({ [SERIF]: YoungSerif_400Regular });
  useReloadOnUpdate(usePathname());

  // If the font can't load, the app carries on with system fonts.
  if (loading || (!fontsLoaded && !fontError)) {
    // Static export renders this into every page, so the mark shows before JavaScript runs too.
    return (
      <View
        testID="auth-splash"
        style={{ flex: 1, backgroundColor: tokens.wall, alignItems: 'center', justifyContent: 'center' }}
      >
        <BrandMark width={96} />
      </View>
    );
  }

  const signedIn = user !== null;
  return (
    // Drags on the shelf need the gesture root around everything.
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* The wall shows behind the clock on every screen; without it, iOS's white clock vanishes on light ones. */}
      <View
        testID="app-frame"
        style={{ flex: 1, paddingTop: statusBarHeight(webWindow), backgroundColor: tokens.wall }}
      >
        {/* The reader's books, the shelf year and rewards, shared by the footer screens and the book page. */}
        <BooksProvider>
          {/* Keyed by reader: a picked year or a decoration waiting to be placed never carries over. */}
          <ShelfYearProvider key={user?.uid ?? 'signed-out'}>
            <RewardsProvider>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Protected guard={signedIn}>
                  {/* The footer screens. Leaving them (signing out) forgets everything in them. */}
                  <Stack.Screen name="(tabs)" options={{ title: 'Overbooked', contentStyle: { backgroundColor: tokens.wall } }} />
                  {/* A book's page, over the footer screens, so back returns to wherever it was opened from. */}
                  <Stack.Screen
                    name="book/[id]"
                    options={{
                      ...webHeaderGap,
                      ...wallHeader,
                      headerShown: true,
                      title: 'Book',
                      headerBackTitle: 'Back',
                      contentStyle: { backgroundColor: tokens.wall },
                    }}
                  />
                </Stack.Protected>
                <Stack.Protected guard={!signedIn}>
                  {/* On the wall too, so iOS's blur under the clock has nothing light to smear. */}
                  <Stack.Screen name="sign-in" options={{ contentStyle: { backgroundColor: tokens.wall } }} />
                  <Stack.Screen name="sign-up" options={{ contentStyle: { backgroundColor: tokens.wall } }} />
                </Stack.Protected>
              </Stack>
            </RewardsProvider>
          </ShelfYearProvider>
        </BooksProvider>
      </View>
    </GestureHandlerRootView>
  );
}
