import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { roomFor } from '@/theme/rooms';

import { useRewards } from './RewardsProvider';

const { tokens } = roomFor();

/** A small gold note above the footer for what a finished book earned. Tap to close. */
export function RewardBanner({ style }: { style?: StyleProp<ViewStyle> }) {
  const { banner, dismiss } = useRewards();
  if (!banner) return null;
  const lines = [
    banner.streak && '3-book streak!',
    banner.level !== null && `Level ${banner.level}`,
    ...banner.unlocked.map((d) => `${d.name} unlocked`),
  ].filter((line): line is string => typeof line === 'string');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[`+${banner.xp} XP`, ...lines].join(', ')}
      accessibilityLiveRegion="polite"
      accessibilityHint="Closes this note"
      onPress={dismiss}
      style={[styles.banner, style]}
    >
      <Text style={styles.xp}>{`+${banner.xp} XP`}</Text>
      {lines.map((line) => (
        <Text key={line} style={styles.line}>
          {line}
        </Text>
      ))}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    alignSelf: 'center',
    backgroundColor: tokens.wallShade,
    borderColor: tokens.reward,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 2,
    minWidth: 180,
  },
  xp: { color: tokens.reward, fontSize: 18, fontWeight: '700' },
  line: { color: tokens.text, fontSize: 15 },
});
