import { Image } from 'expo-image';

import { sizeOf, type Decoration, type Variant } from './decorations';

/** A decoration's art at `unit` points per grid unit, hanging leaves included; locked ones are faint. */
export function DecorationArt({
  decoration,
  unit,
  locked = false,
  variant,
  mirrored = false,
}: {
  decoration: Decoration;
  unit: number;
  locked?: boolean;
  variant?: Variant;
  mirrored?: boolean;
}) {
  const { width, height, hang } = sizeOf(decoration, variant);
  return (
    <Image
      testID={`decoration-${decoration.id}`}
      source={decoration.variants.m.art}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: width * unit,
        height: (height + hang) * unit,
        opacity: locked ? 0.25 : 1,
        ...(mirrored && { transform: [{ scaleX: -1 }] }),
      }}
      contentFit="contain"
    />
  );
}
