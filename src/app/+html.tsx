import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import { type PropsWithChildren } from 'react';

import { roomFor } from '@/theme/rooms';

// Web-only root HTML, rendered in Node.js during static export (no DOM access here).
// Adds the manifest and the iOS tags that let Overbooked install to the home screen
// and open full-screen.
export default function Root({ children }: PropsWithChildren) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } = useServerDocumentContext();

  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <meta name="apple-mobile-web-app-title" content="Overbooked" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        {/* The page runs behind the clock, which iOS draws in white. The root layout leaves room
            for it (statusBarHeight) with the wall color behind. iOS reads this only when the app
            is added to the Home Screen. */}
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="theme-color" content="#1f3b3a" />
        <ScrollViewStyleReset />
        {/* Any page background iOS shows around the app (e.g. when scrolling past the end) is the wall. */}
        <style dangerouslySetInnerHTML={{ __html: `html, body { background-color: ${roomFor().tokens.wall}; }` }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
