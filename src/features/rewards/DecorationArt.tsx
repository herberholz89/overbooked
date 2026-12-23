import { Image } from 'expo-image';
import { View } from 'react-native';

import { artBox, sizeOf, type Decoration, type Variant } from './decorations';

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
  const art = artBox(decoration, variant);
  return (
    <View style={{ width: width * unit, height: (height + hang) * unit }}>
      <Image
        testID={`decoration-${decoration.id}`}
        source={decoration.variants.m.art}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          position: 'absolute',
          left: art.left * unit,
          top: art.top * unit,
          width: art.width * unit,
          height: art.height * unit,
          opacity: locked ? 0.25 : 1,
          ...(mirrored && { transform: [{ scaleX: -1 }] }),
        }}
        contentFit="contain"
      />
    </View>
  );
}
