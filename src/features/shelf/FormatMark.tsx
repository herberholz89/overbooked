import { View } from 'react-native';

import type { BookFormat } from '@/features/books/types';

/** A small headphone arc for audiobooks, a tablet outline for ebooks, nothing for print. */
export function FormatMark({ format, color, size }: { format: BookFormat; color: string; size: number }) {
  if (format === 'print') return null;

  const line = Math.max(1, Math.round(size / 8));
  if (format === 'ebook') {
    return (
      <View
        testID="format-mark-ebook"
        style={{ width: size * 0.75, height: size, borderWidth: line, borderColor: color, borderRadius: line * 1.5 }}
      />
    );
  }

  const ear = { width: size * 0.3, height: size * 0.5, borderRadius: size * 0.12, backgroundColor: color };
  return (
    <View testID="format-mark-audiobook" style={{ width: size, height: size }}>
      <View
        style={{
          height: size * 0.6,
          marginHorizontal: size * 0.08,
          borderWidth: line,
          borderBottomWidth: 0,
          borderColor: color,
          borderTopLeftRadius: size / 2,
          borderTopRightRadius: size / 2,
        }}
      />
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={ear} />
        <View style={ear} />
      </View>
    </View>
  );
}
