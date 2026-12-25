import { StyleSheet, Text, View } from 'react-native';

import { SERIF } from '@/theme/fonts';
import type { RoomTokens } from '@/theme/rooms';

import { TITLE_LINE_HEIGHT } from './titleFit';

/** The part of a spine's width its darker edge covers. */
const EDGE = 0.18;
/** Titles sit in the lighter part of the spine, slightly off center. */
export const TITLE_ACROSS = 0.92;

/** One line near each end of a spine, `offset` in from it, and the darker edge along its side. */
export function SpineTrim({
  lying = false,
  offset,
  band,
  bandColor,
  thickness,
  tokens,
}: {
  lying?: boolean;
  offset: number;
  band: number;
  bandColor: string;
  thickness: number;
  tokens: RoomTokens;
}) {
  const color = { backgroundColor: bandColor };
  const edge = { backgroundColor: tokens.shadow, opacity: 0.25 };
  const across = lying ? { top: 0, bottom: 0, width: band } : { left: 0, right: 0, height: band };
  return (
    <>
      <View testID="spine-band" style={[styles.part, across, color, lying ? { left: offset } : { top: offset }]} />
      <View testID="spine-band" style={[styles.part, across, color, lying ? { right: offset } : { bottom: offset }]} />
      <View
        testID="spine-edge"
        style={[
          styles.part,
          edge,
          lying
            ? { left: 0, right: 0, bottom: 0, height: thickness * EDGE }
            : { top: 0, bottom: 0, right: 0, width: thickness * EDGE },
        ]}
      />
    </>
  );
}

/** A title already fitted by `fitTitle`, one line at a time. `length` is the room it was fitted to. */
export function SpineTitle({
  title,
  length,
  color,
  sideways = false,
}: {
  title: { fontSize: number; lines: string[] };
  length: number;
  color: string;
  sideways?: boolean;
}) {
  const { fontSize, lines } = title;
  return (
    // Slightly longer than the room, so rounding never cuts a line that was fitted exactly.
    <View
      testID="spine-title-lines"
      style={[styles.lines, { width: length + 2 }, sideways && { transform: [{ rotate: '90deg' }] }]}
    >
      {lines.map((line, i) => (
        <Text
          key={i}
          numberOfLines={1}
          style={[styles.title, { color, fontSize, lineHeight: fontSize * (lines.length > 1 ? TITLE_LINE_HEIGHT : 1.4) }]}
        >
          {line}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  part: { position: 'absolute' },
  lines: { flexShrink: 0 },
  title: { fontFamily: SERIF, textAlign: 'center' },
});
