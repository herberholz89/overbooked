import { useEffect, useRef } from 'react';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { PrimaryButton, TextButton, wallButton } from '@/features/auth/formParts';
import type { Decoration, DecorLook, Variant } from '@/features/rewards/decorations';
import { SERIF } from '@/theme/fonts';
import { roomFor } from '@/theme/rooms';

const { tokens } = roomFor();
const SIZES: { variant: Variant; label: string }[] = [
  { variant: 's', label: 'Small' },
  { variant: 'm', label: 'Medium' },
  { variant: 'l', label: 'Large' },
];

/** A swipe closes the sheet when it's let go this far down, or while still moving down this fast. */
const CLOSE_DISTANCE = 80;
const CLOSE_SPEED = 500;
const SLIDE_MS = 150;
/** A click this soon after a swipe is the swipe's own, not a tap. */
const CLICK_AFTER_SWIPE_MS = 300;

/**
 * What a tap on a decoration on a shelf opens: its size, mirroring, and taking this copy off. Sizes
 * that wouldn't fit where it stands are disabled. Every change is saved as it's made.
 * Done, a tap above it or a swipe down closes it.
 */
export function DecorationSheet({
  visible,
  decoration,
  look,
  fits,
  onLook,
  onRemove,
  onClose,
}: {
  visible: boolean;
  decoration: Decoration;
  look: DecorLook;
  fits: Record<Variant, boolean>;
  onLook: (look: DecorLook) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const variant = look.variant ?? 'm';
  const mirrored = !!look.mirrored;

  const { height } = useWindowDimensions();
  const ty = useSharedValue(0);
  const closing = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (closing.current) clearTimeout(closing.current);
    },
    [],
  );
  // The buttons move with the finger, so a browser clicks the one a swipe started on. Ignore that click.
  const swipedUntil = useRef(0);
  const unlessSwiped = (press: () => void) => () => {
    if (Date.now() >= swipedUntil.current) press();
  };
  const swipe = usePanGesture({
    testID: 'decoration-sheet-swipe',
    runOnJS: true,
    // Only a mostly downward drag, so taps on the buttons still count.
    activeOffsetY: 10,
    failOffsetX: [-20, 20],
    onActivate: () => {
      swipedUntil.current = Infinity;
    },
    onUpdate: (e) => {
      if (!closing.current) ty.value = Math.max(0, e.translationY);
    },
    onDeactivate: (e) => {
      swipedUntil.current = Date.now() + CLICK_AFTER_SWIPE_MS;
      if (closing.current) return;
      const down = e.velocityY > CLOSE_SPEED || (e.translationY > CLOSE_DISTANCE && e.velocityY > -CLOSE_SPEED);
      if (e.canceled || !down) {
        ty.value = withTiming(0, { duration: SLIDE_MS });
        return;
      }
      // Slide the rest of the way out, then close.
      ty.value = withTiming(height, { duration: SLIDE_MS });
      closing.current = setTimeout(onClose, SLIDE_MS);
    },
  });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: ty.value }] }));

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {/* A native modal is its own window, so it needs its own root for gestures. */}
      <GestureHandlerRootView style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
        <GestureDetector gesture={swipe}>
          <Animated.View style={slide}>
            {/* touch-action goes on a view Gesture Handler doesn't set it on (see Draggable). */}
            <View style={[styles.sheet, styles.touch]}>
              <View style={styles.grabber} />
              <Text style={styles.heading} accessibilityRole="header">
                {decoration.name}
              </Text>

              <View style={styles.row}>
                {SIZES.map(({ variant: v, label }) => {
                  const selected = v === variant;
                  const disabled = !selected && !fits[v];
                  return (
                    <Pressable
                      key={v}
                      accessibilityRole="button"
                      accessibilityLabel={label}
                      accessibilityState={{ selected, disabled }}
                      disabled={disabled}
                      onPress={unlessSwiped(() => !selected && onLook({ variant: v }))}
                      style={[styles.size, selected && styles.sizeSelected, disabled && styles.sizeDisabled]}
                    >
                      <Text style={[styles.sizeText, selected && styles.sizeTextSelected]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                accessibilityRole="switch"
                accessibilityLabel="Mirror"
                accessibilityState={{ checked: mirrored }}
                onPress={unlessSwiped(() => onLook({ mirrored: !mirrored }))}
                style={styles.toggle}
              >
                <Text style={styles.toggleText}>Mirror</Text>
                <View style={[styles.track, mirrored && styles.trackOn]}>
                  <View style={[styles.knob, mirrored && styles.knobOn]} />
                </View>
              </Pressable>

              <TextButton title="Take off the shelf" onPress={unlessSwiped(onRemove)} color={tokens.textMuted} />
              <PrimaryButton title="Done" onPress={unlessSwiped(onClose)} {...wallButton} />
            </View>
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: { flex: 1 },
  // touch-action isn't in React Native's style types; react-native-web passes it through.
  touch: { touchAction: 'none' } as object,
  grabber: { width: 36, height: 5, borderRadius: 3, backgroundColor: tokens.textMuted, opacity: 0.5, alignSelf: 'center', marginTop: -12 },
  sheet: {
    backgroundColor: tokens.wallShade,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 24,
    paddingBottom: 40,
    gap: 16,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  heading: { fontFamily: SERIF, fontSize: 22, color: tokens.text },
  row: { flexDirection: 'row', gap: 8 },
  size: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: tokens.textMuted,
    alignItems: 'center',
  },
  sizeSelected: { backgroundColor: tokens.light, borderColor: tokens.light },
  sizeDisabled: { opacity: 0.35 },
  sizeText: { color: tokens.text, fontSize: 15 },
  sizeTextSelected: { color: tokens.wall, fontWeight: '600' },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  toggleText: { color: tokens.text, fontSize: 16 },
  track: { width: 44, height: 26, borderRadius: 13, backgroundColor: tokens.wall, padding: 3 },
  trackOn: { backgroundColor: tokens.light },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: tokens.textMuted },
  knobOn: { backgroundColor: tokens.wall, alignSelf: 'flex-end' },
});
