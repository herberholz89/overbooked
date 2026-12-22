import { View } from 'react-native';

import { DecorationArt } from '@/features/rewards/DecorationArt';
import { decorationById, sizeOf, type DecorLook } from '@/features/rewards/decorations';

/**
 * One decoration copy, as tall as it stands. Hanging leaves are clipped here and drawn by the
 * bookcase's hang layer instead, so they cover the row below and never catch taps.
 */
export function DecorationPiece({ decorationId, look, unit }: { decorationId: string; look: DecorLook; unit: number }) {
  const decoration = decorationById(decorationId);
  if (!decoration) return null;
  const { width, height } = sizeOf(decoration, look.variant);
  return (
    <View
      accessible
      accessibilityLabel={look.mirrored ? `${decoration.name}, mirrored` : decoration.name}
      style={{ width: width * unit, height: height * unit, overflow: 'hidden' }}
    >
      <DecorationArt decoration={decoration} unit={unit} variant={look.variant} mirrored={look.mirrored} />
    </View>
  );
}
