import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';

import { sizedCoverUrl } from './coverUrl';

type Size = { width: number; height: number };

/** The biggest size that fits in `space` with the picture's own shape. */
export function fitCover(space: Size, picture: Size): Size {
  if (!picture.width || !picture.height) return space;
  const scale = Math.min(space.width / picture.width, space.height / picture.height);
  return { width: picture.width * scale, height: picture.height * scale };
}

/**
 * A book's cover picture, asked for at the size it's shown. If that won't load, the saved picture;
 * if that won't either (or there's none), the fallback. Open Library answers a missing cover with a
 * blank 1 × 1 picture rather than an error, so that counts as not loading.
 *
 * The whole cover shows, in its own shape (art books are often square), as big as fits in
 * width × height and standing at the bottom of it. Until the picture loads it takes the whole space.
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
  // The loaded picture's size, for the address it came from.
  const [loaded, setLoaded] = useState<{ uri: string } & Size>();
  const fail = (uri: string) => setFailed((was) => [...was, uri]);
  const space = { width, height };
  const shown = loaded && loaded.uri === current ? fitCover(space, loaded) : space;

  return (
    <View testID="cover-space" style={[styles.space, space]}>
      {current ? (
        <View testID="cover-frame" style={[styles.cover, shown]}>
          <Image
            testID="cover-image"
            source={{ uri: current }}
            contentFit="contain"
            onLoad={({ source: { width: w, height: h } }) => {
              if (w === 1 && h === 1) fail(current);
              else setLoaded({ uri: current, width: w, height: h });
            }}
            onError={() => fail(current)}
            style={[shown, { backgroundColor: background }]}
          />
        </View>
      ) : (
        fallback
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  space: { justifyContent: 'flex-end', alignItems: 'center' },
  cover: { overflow: 'hidden', borderRadius: 2 },
});
