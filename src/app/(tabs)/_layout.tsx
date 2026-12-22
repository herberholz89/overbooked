import { BottomTabBar, Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';

import { FooterIcon, type FooterIconName } from '@/components/FooterIcon';
import { BooksProvider } from '@/features/books/BooksProvider';
import { RewardBanner } from '@/features/rewards/RewardBanner';
import { RewardsProvider } from '@/features/rewards/RewardsProvider';
import { ShelfYearProvider } from '@/features/shelf/ShelfYear';
import { homeIndicatorHeight, type DisplayWindow } from '@/lib/displayMode';
import { roomFor } from '@/theme/rooms';

const { tokens } = roomFor();

// navigator.standalone is iOS-only, so it's missing from the DOM types.
const webWindow = typeof window === 'undefined' ? undefined : (window as unknown as DisplayWindow);

function icon(name: FooterIconName) {
  return function TabIcon({ focused }: { focused: boolean }) {
    return <FooterIcon name={name} focused={focused} />;
  };
}

/** The footer, with the reward banner floating just above it on every screen. */
function Footer(props: BottomTabBarProps) {
  return (
    <View>
      <View pointerEvents="box-none" style={styles.bannerSpot}>
        <RewardBanner />
      </View>
      <BottomTabBar {...props} />
    </View>
  );
}

// Every footer screen stays mounted; Add a book clears itself when the reader leaves it (see add/_layout).
export default function TabsLayout() {
  const homeIndicator = homeIndicatorHeight(webWindow);
  return (
    <BooksProvider>
      {/* The shelf's year, shared with Decor, which puts decorations on that shelf. */}
      <ShelfYearProvider>
        <RewardsProvider>
          <Tabs
            tabBar={(props) => <Footer {...props} />}
            // Only replaces the real inset where iOS reports none.
            safeAreaInsets={homeIndicator > 0 ? { bottom: homeIndicator } : undefined}
            screenOptions={{
              headerShown: false,
              sceneStyle: { backgroundColor: tokens.wall },
              tabBarStyle: { backgroundColor: tokens.wallShade, borderTopColor: tokens.shadow },
              tabBarActiveTintColor: tokens.text,
              tabBarInactiveTintColor: tokens.textMuted,
            }}
          >
            <Tabs.Screen name="index" options={{ title: 'Shelf', tabBarIcon: icon('shelf') }} />
            {/* Leaving Add a book closes its later pages, so coming back starts on a fresh search. */}
            <Tabs.Screen name="add" options={{ title: 'Add a book', tabBarIcon: icon('add'), popToTopOnBlur: true }} />
            <Tabs.Screen name="decor" options={{ title: 'Decor', tabBarIcon: icon('decor') }} />
            <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('profile') }} />
          </Tabs>
        </RewardsProvider>
      </ShelfYearProvider>
    </BooksProvider>
  );
}

const styles = StyleSheet.create({
  // Floats over the screen above the footer, so showing it moves nothing. High enough to clear the
  // shelf's streak and level line, which is what the reader wants to see change.
  bannerSpot: { position: 'absolute', bottom: '100%', left: 0, right: 0, paddingBottom: 64, alignItems: 'center' },
});
