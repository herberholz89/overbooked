import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';

import { sizedCoverUrl } from './coverUrl';

/**
 * A book's cover picture, asked for at the size it's shown. If that won't load, the saved picture;
 * if that won't either (or there's none), the fallback.
 */
export function BookCover({
  url,
  width,
  height,
  background,
  fallback,
}: {
  url: string | undefined;
  width: number;
  height: number;
  /** Shown while the picture loads. */
  background: string;
  fallback: ReactNode;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const tries = url ? [...new Set([sizedCoverUrl(url, Math.ceil(width * PixelRatio.get())), url])] : [];
  const current = tries.find((t) => !failed.includes(t));

  return (
    <View style={[styles.cover, { width, height }]}>
      {current ? (
        <Image
          testID="cover-image"
          source={{ uri: current }}
          contentFit="cover"
          onError={() => setFailed((was) => [...was, current])}
          style={{ width, height, backgroundColor: background }}
        />
      ) : (
        fallback
      )}
    </View>
  );
}

const styles = StyleSheet.create({ cover: { overflow: 'hidden', borderRadius: 2 } });
