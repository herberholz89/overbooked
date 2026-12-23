import { useEffect, useLayoutEffect, useRef, type PropsWithChildren } from 'react';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

/** How long a finger rests on a piece before it can be dragged. Shorter would fight scrolling and taps. */
export const HOLD_MS = 200;
// A single tap waits this long for a second one before it counts (500 ms by default felt slow).
export const DOUBLE_TAP_MS = 250;

/** A drag so far: the translation, and where the touch started inside the piece, in points. */
export type DragMove = { dx: number; dy: number; x: number; y: number };

const SPRING_BACK_MS = 150;

/**
 * Turns touches on one shelf piece into hold-to-drag, double-tap and tap. The piece follows the finger;
 * the bookcase decides what a drop means: `onDrop` returns the change to make, or null to spring the
 * piece back. A change of `shakeKey` plays a small shake (the gentle "no").
 */
export function Draggable({
  testID,
  enabled,
  onStart,
  onMove,
  onDrop,
  onCancel,
  onBlocked,
  onDoubleTap,
  onTap,
  shakeKey = 0,
  children,
}: PropsWithChildren<{
  testID: string;
  /** False while arranging is off: a hold then calls onBlocked instead of dragging. */
  enabled: boolean;
  onStart: (move: DragMove) => void;
  onMove: (move: DragMove) => void;
  /** The change a drop makes (run a moment later, see below), or null to spring back. */
  onDrop: (move: DragMove) => (() => void) | null;
  onCancel: () => void;
  onBlocked?: () => void;
  onDoubleTap?: () => void;
  onTap?: () => void;
  shakeKey?: number;
}>) {
  const start = useRef({ x: 0, y: 0 });
  const active = useRef(false);
  const landed = useRef(false);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const shake = useSharedValue(0);
  const opacity = useSharedValue(1);
  const move = (e: { translationX: number; translationY: number }): DragMove => ({
    dx: e.translationX,
    dy: e.translationY,
    ...start.current,
  });
  const springBack = () => {
    tx.value = withTiming(0, { duration: SPRING_BACK_MS });
    ty.value = withTiming(0, { duration: SPRING_BACK_MS });
  };

  const pan = usePanGesture({
    testID: `${testID}-drag`,
    runOnJS: true,
    activateAfterLongPress: HOLD_MS,
    onBegin: (e) => {
      start.current = { x: e.x, y: e.y };
    },
    onActivate: (e) => {
      if (!enabled) {
        onBlocked?.();
        return;
      }
      active.current = true;
      onStart(move(e));
    },
    onUpdate: (e) => {
      if (!active.current) return;
      tx.value = e.translationX;
      ty.value = e.translationY;
      onMove(move(e));
    },
    onDeactivate: (e) => {
      if (!active.current) return;
      active.current = false;
      if (e.canceled) {
        onCancel();
        springBack();
        return;
      }
      const commit = onDrop(move(e));
      if (!commit) {
        springBack();
        return;
      }
      // iOS Safari left a picture of a piece behind when the drop took it off the shelf (into a
      // stack) while it was still moved away from its place. So hide it and put it back first, and
      // make the change two frames later, once that has been drawn.
      opacity.value = 0;
      tx.value = 0;
      ty.value = 0;
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          landed.current = true;
          commit();
        }),
      );
    },
  });
  const doubleTap = useTapGesture({
    testID: `${testID}-double-tap`,
    runOnJS: true,
    numberOfTaps: 2,
    maxDelay: DOUBLE_TAP_MS,
    maxDistance: 10,
    enabled: onDoubleTap !== undefined,
    onActivate: () => onDoubleTap?.(),
  });
  const tap = useTapGesture({
    testID: `${testID}-tap`,
    runOnJS: true,
    maxDistance: 10,
    enabled: onTap !== undefined,
    onActivate: () => onTap?.(),
  });
  const gesture = useExclusiveGestures(doubleTap, tap, pan);

  // The render after a landed drop draws the piece in its new place: show it again there.
  useLayoutEffect(() => {
    if (!landed.current) return;
    landed.current = false;
    opacity.value = 1;
  });

  useEffect(() => {
    if (shakeKey === 0) return;
    shake.value = withSequence(
      withTiming(-4, { duration: 50 }),
      withTiming(4, { duration: 80 }),
      withTiming(-2, { duration: 60 }),
      withTiming(0, { duration: 50 }),
    );
  }, [shakeKey, shake]);
  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: tx.value + shake.value }, { translateY: ty.value }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View testID={testID} style={style}>
        {/* Gesture Handler sets touch-action on the outer view once per gesture, and a disabled one
            (the tap on a book) puts the page's pan-x pan-y back, so iOS scrolled a bookcase with
            added rows instead of dragging. This view is never touched by it. */}
        <View testID={`${testID}-touch`} style={styles.touch}>
          {children}
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  // touch-action isn't in React Native's style types; react-native-web passes it through.
  touch: { touchAction: 'none' } as object,
});
