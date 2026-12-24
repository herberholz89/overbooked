import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import { type PropsWithChildren } from 'react';

import { roomFor } from '@/theme/rooms';
import { STARTUP_SCREENS, startupImagePath, startupMedia } from '@/theme/startupImages';

// Web-only root HTML, rendered in Node.js during static export (no DOM access here).
// Adds the manifest and the iOS tags that let Overbooked install to the home screen
// and open full-screen.
const REGISTER_WORKER =
  "if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));";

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
        {/* Which build this page is from, so an open copy can tell when a newer one is live (appUpdate.ts). */}
        {process.env.EXPO_PUBLIC_BUILD_TIME && <meta name="build" content={process.env.EXPO_PUBLIC_BUILD_TIME} />}
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <meta name="apple-mobile-web-app-title" content="Overbooked" />
        {/* Shown while the installed app starts, instead of a white screen. iOS reads them only
            when the app is added to the Home Screen. */}
        {STARTUP_SCREENS.map((screen) => (
          <link key={startupImagePath(screen)} rel="apple-touch-startup-image" media={startupMedia(screen)} href={startupImagePath(screen)} />
        ))}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        {/* The page runs behind the clock, which iOS draws in white. The root layout leaves room
            for it (statusBarHeight) with the wall color behind. iOS reads this only when the app
            is added to the Home Screen. */}
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="theme-color" content={roomFor().tokens.wall} />
        <ScrollViewStyleReset />
        {/* iOS tints the area behind the clock with the page background, so it's the wall on every screen. */}
        <style dangerouslySetInnerHTML={{ __html: `html, body { background-color: ${roomFor().tokens.wall}; }` }} />
        {/* In the installed iPhone app, the 100% height set above stops 62pt short of the screen. So does
            100dvh, once the keyboard has pushed the page up. */}
        <style dangerouslySetInnerHTML={{ __html: '@media (display-mode: standalone) { html, body, #root { height: 100lvh; } }' }} />
        {/* No pinch or double-tap zoom. Set on every element because on iOS a scrolling area doesn't
            pick it up from the page around it. */}
        <style dangerouslySetInnerHTML={{ __html: '* { touch-action: pan-x pan-y; }' }} />
        {/* Holding still on a picture made iOS lift a copy of it and take the touch, so a cover or a
            decoration never started its own drag. Pictures never take touches; what holds them does. */}
        <style
          dangerouslySetInnerHTML={{
            __html: 'img { -webkit-user-drag: none; -webkit-touch-callout: none; pointer-events: none; }',
          }}
        />
        {/* The service worker keeps the app's files so it opens offline. Production builds only:
            under `expo start` it would serve an old bundle. */}
        {process.env.NODE_ENV === 'production' && <script dangerouslySetInnerHTML={{ __html: REGISTER_WORKER }} />}
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
