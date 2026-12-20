import { ScrollView, StyleSheet, Text } from 'react-native';

import { SERIF } from '@/theme/fonts';
import { roomFor } from '@/theme/rooms';

const { tokens } = roomFor();

export default function DecorScreen() {
  return (
    <ScrollView style={{ backgroundColor: tokens.wall }} contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Decor</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  heading: { fontFamily: SERIF, fontSize: 28, color: tokens.text },
});
