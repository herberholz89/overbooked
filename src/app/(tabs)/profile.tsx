import { ScrollView, StyleSheet, Text } from 'react-native';

import { signOutUser } from '@/features/auth/authService';
import { TextButton } from '@/features/auth/formParts';
import { useAuth } from '@/features/auth/useAuth';
import { SERIF } from '@/theme/fonts';
import { roomFor } from '@/theme/rooms';

const { tokens } = roomFor();

export default function ProfileScreen() {
  const { user } = useAuth();
  const buildTime = process.env.EXPO_PUBLIC_BUILD_TIME ?? 'dev';
  return (
    <ScrollView style={{ backgroundColor: tokens.wall }} contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Profile</Text>
      <Text style={styles.text}>Signed in as {user?.displayName ?? user?.email ?? 'unknown'}</Text>
      <TextButton title="Sign out" onPress={() => void signOutUser()} color={tokens.text} />
      <Text style={styles.small}>Build {buildTime}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  heading: { fontFamily: SERIF, fontSize: 28, color: tokens.text },
  text: { fontSize: 16, color: tokens.text },
  small: { fontSize: 12, color: tokens.textMuted, marginTop: 24 },
});
