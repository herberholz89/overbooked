import { YoungSerif_400Regular } from "@expo-google-fonts/young-serif/400Regular";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import type { ComponentProps } from "react";
import { Platform, View } from "react-native";

import { useAuth } from "@/features/auth/useAuth";
import { BooksProvider } from "@/features/books/BooksProvider";
import { statusBarHeight, type DisplayWindow } from "@/lib/displayMode";
import { SERIF } from "@/theme/fonts";
import { roomFor } from "@/theme/rooms";

// On the installed iPhone web app iOS softly blurs content just below the status bar; extra space above the header keeps its title clear of the blur.
// headerStatusBarHeight is passed through to the header on web but missing from the Stack's
// types, hence the cast. Native builds keep the real status bar inset.
const WEB_STATUS_BAR_GAP = 12;
const screenOptions = (
  Platform.OS === "web" ? { headerStatusBarHeight: WEB_STATUS_BAR_GAP } : {}
) as ComponentProps<typeof Stack>["screenOptions"];

// navigator.standalone is iOS-only, so it's missing from the DOM types.
const webWindow =
  typeof window === "undefined"
    ? undefined
    : (window as unknown as DisplayWindow);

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

  // If the font can't load, the app carries on with system fonts.
  if (loading || (!fontsLoaded && !fontError)) {
    return (
      <View
        testID="auth-splash"
        style={{ flex: 1, backgroundColor: tokens.wall }}
      />
    );
  }

  const signedIn = user !== null;
  return (
    // The wall shows behind the clock on every screen; without it, iOS's white clock vanishes on light ones.
    <View
      testID="app-frame"
      style={{
        flex: 1,
        paddingTop: statusBarHeight(webWindow),
        backgroundColor: tokens.wall,
      }}
    >
      {/* The header gives pushed screens a back button. */}
      <BooksProvider>
        <Stack screenOptions={screenOptions}>
          <Stack.Protected guard={signedIn}>
            {/* No title bar: the shelf speaks for itself. */}
            <Stack.Screen
              name="index"
              options={{
                title: "Overbooked",
                headerShown: false,
                contentStyle: { backgroundColor: tokens.wall },
              }}
            />
            <Stack.Screen
              name="add"
              options={{
                title: "Add a book",
                headerBackTitle: "Back",
                ...wallHeader,
              }}
            />
          </Stack.Protected>
          <Stack.Protected guard={!signedIn}>
            <Stack.Screen name="sign-in" options={{ headerShown: false }} />
            <Stack.Screen name="sign-up" options={{ headerShown: false }} />
          </Stack.Protected>
        </Stack>
      </BooksProvider>
    </View>
  );
}
