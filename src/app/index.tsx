import { useSyncExternalStore } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { signOutUser } from '@/features/auth/authService';
import { PrimaryButton } from '@/features/auth/formParts';
import { useAuth } from '@/features/auth/useAuth';
import { isStandalone } from '@/lib/displayMode';

const noSubscribe = () => () => {};

function readStandalone(): boolean {
  const win = Platform.OS === 'web' && typeof window !== 'undefined' ? window : undefined;
  return isStandalone(win as Parameters<typeof isStandalone>[0]);
}

// Milestone 1 check screen: shows the things to verify on the phone.
export default function HomeScreen() {
  const { user } = useAuth();
  // The server snapshot (false) is used for the static HTML render in Node; the client reads the real value.
  const standalone = useSyncExternalStore(noSubscribe, readStandalone, () => false);

  const buildTime = process.env.EXPO_PUBLIC_BUILD_TIME ?? 'dev';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Overbooked</Text>
      <Text>Signed in as {user?.displayName ?? user?.email ?? 'unknown'}</Text>
      <Text>{standalone ? 'Opened from home screen' : 'Opened in browser'}</Text>
      <Text style={styles.small}>Build {buildTime}</Text>
      <PrimaryButton title="Sign out" onPress={() => void signOutUser()} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24 },
  title: { fontSize: 28, fontWeight: '600', marginBottom: 8 },
  small: { fontSize: 12, opacity: 0.7 },
});
