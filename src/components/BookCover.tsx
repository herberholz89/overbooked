import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

/** A book's cover picture, or the fallback when there's none or it won't load. */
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
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  return (
    <View style={[styles.cover, { width, height }]}>
      {url && url !== failedUrl ? (
        <Image
          testID="cover-image"
          source={{ uri: url }}
          contentFit="cover"
          onError={() => setFailedUrl(url)}
          style={{ width, height, backgroundColor: background }}
        />
      ) : (
        fallback
      )}
    </View>
  );
}

const styles = StyleSheet.create({ cover: { overflow: 'hidden', borderRadius: 2 } });
