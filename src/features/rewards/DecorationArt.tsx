import { Image } from 'expo-image';

import type { Decoration } from './decorations';

/** A decoration's art at `unit` points per grid unit; locked ones are faint. */
export function DecorationArt({ decoration, unit, locked = false }: { decoration: Decoration; unit: number; locked?: boolean }) {
  const { width, height, hang = 0, art } = decoration.variants.m;
  return (
    <Image
      testID={`decoration-${decoration.id}`}
      source={art}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: width * unit, height: (height + hang) * unit, opacity: locked ? 0.25 : 1 }}
      contentFit="contain"
    />
  );
}
