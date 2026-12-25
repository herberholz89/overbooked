import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

import { BookCover } from '@/components/BookCover';
import { GeneratedCover } from '@/features/shelf/GeneratedCover';
import { spineLook } from '@/features/shelf/spineColor';
import type { RoomTokens } from '@/theme/rooms';

import type { Book } from './types';

export const FLIP_MS = 350;

/**
 * The book's cover, turning to face the reader when the page opens: it starts edge-on, like the
 * spine they tapped. With Reduce Motion it simply shows.
 */
export function FlipCover({ book, width, height, tokens }: { book: Book; width: number; height: number; tokens: RoomTokens }) {
  const look = spineLook(book, tokens);
  const [angle] = useState(() => new Animated.Value(90));

  useEffect(() => {
    let stopped = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (stopped) return;
      if (reduce) angle.setValue(0);
      else Animated.timing(angle, { toValue: 0, duration: FLIP_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    });
    return () => {
      stopped = true;
      angle.stopAnimation();
    };
  }, [angle]);

  const rotateY = angle.interpolate({ inputRange: [0, 90], outputRange: ['0deg', '90deg'] });
  const turning = { transform: [{ perspective: 800 }, { rotateY }] };

  return (
    // Hidden from screen readers: the title under it already says it.
    <Animated.View testID="flip-cover" aria-hidden style={turning}>
      <BookCover
        url={book.coverUrl}
        width={width}
        height={height}
        background={tokens.shadow}
        fallback={
          <GeneratedCover book={book} width={width} height={height} color={look.color} textColor={look.text} />
        }
      />
    </Animated.View>
  );
}
