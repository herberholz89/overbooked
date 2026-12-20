import { Tabs } from 'expo-router';

import { FooterIcon, type FooterIconName } from '@/components/FooterIcon';
import { BooksProvider } from '@/features/books/BooksProvider';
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

// Every footer screen stays mounted, which is what keeps a half-added book while the reader looks elsewhere.
export default function TabsLayout() {
  const homeIndicator = homeIndicatorHeight(webWindow);
  return (
    <BooksProvider>
      <Tabs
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
        <Tabs.Screen name="add" options={{ title: 'Add a book', tabBarIcon: icon('add') }} />
        <Tabs.Screen name="decor" options={{ title: 'Decor', tabBarIcon: icon('decor') }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('profile') }} />
      </Tabs>
    </BooksProvider>
  );
}
