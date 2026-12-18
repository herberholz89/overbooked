import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import { type PropsWithChildren } from 'react';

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
        {/* "default", not "black-translucent": iOS 26.1+ can draw the page under the status bar
            yet report env(safe-area-inset-top) as 0, so the header landed under the clock.
            With "default", iOS keeps the status bar area and the page starts below it. */}
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="theme-color" content="#1f3b3a" />
        <ScrollViewStyleReset />
        {/* Any page background iOS shows around the app (e.g. a strip at the bottom) matches the
            screen background (React Navigation's light theme). */}
        <style dangerouslySetInnerHTML={{ __html: 'html, body { background-color: #f2f2f2; }' }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
