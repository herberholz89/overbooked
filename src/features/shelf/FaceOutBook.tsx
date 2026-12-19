import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Book } from '@/features/books/types';
import type { RoomTokens } from '@/theme/rooms';

import { bookLabel } from './bookLabel';
import { GeneratedCover } from './GeneratedCover';
import { FACEOUT_WIDTH, STANDING_HEIGHT } from './grid';

/** The book being read, standing with its cover showing. */
export function FaceOutBook({ book, unit, tokens }: { book: Book; unit: number; tokens: RoomTokens }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const width = FACEOUT_WIDTH * unit;
  const height = STANDING_HEIGHT * unit;
  const { coverUrl } = book;

  return (
    <View accessible accessibilityLabel={`Reading now: ${bookLabel(book)}`} style={[styles.book, { width, height }]}>
      {coverUrl && coverUrl !== failedUrl ? (
        <Image
          testID="cover-image"
          source={{ uri: coverUrl }}
          contentFit="cover"
          onError={() => setFailedUrl(coverUrl)}
          style={{ width, height, backgroundColor: tokens.shadow }}
        />
      ) : (
        <GeneratedCover book={book} width={width} height={height} tokens={tokens} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ book: { overflow: 'hidden', borderRadius: 2 } });
