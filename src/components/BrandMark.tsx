import { Image } from 'expo-image';

const MARK = require('../../assets/brand/mark.svg');

/** The three books on their shelf, the app's mark. Square, like the drawing's viewBox. */
export function BrandMark({ width }: { width: number }) {
  return (
    <Image
      testID="brand-mark"
      source={MARK}
      accessibilityLabel="Overbooked"
      style={{ width, height: width }}
      contentFit="contain"
    />
  );
}
