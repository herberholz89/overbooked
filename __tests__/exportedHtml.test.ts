import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const htmlPath = join(__dirname, '../dist/index.html');
const exported = existsSync(htmlPath);

if (!exported) {
  console.warn('Skipping exportedHtml tests: run `npx expo export -p web` first to create dist/index.html.');
}

(exported ? describe : describe.skip)('exported index.html', () => {
  const html = exported ? readFileSync(htmlPath, 'utf8') : '';

  test.each([
    ['links the manifest', 'rel="manifest" href="/manifest.json"'],
    ['has an apple-touch-icon', 'rel="apple-touch-icon"'],
    ['sets the home-screen title', 'name="apple-mobile-web-app-title" content="Overbooked"'],
    ['opens full-screen', 'name="apple-mobile-web-app-capable" content="yes"'],
    ['covers the notch area', 'viewport-fit=cover'],
    ['draws the page behind the clock', 'name="apple-mobile-web-app-status-bar-style" content="black-translucent"'],
    ['shows the dark wall around the app', 'background-color: #1f3b3a'],
    ['scrolls but never zooms', '* { touch-action: pan-x pan-y; }'],
    // iOS lifts a copy of a held picture and takes the touch, so a held cover or decoration never dragged.
    ['registers the service worker', "navigator.serviceWorker.register('/sw.js')"],
    ['never lets iOS pick up a picture', 'img { -webkit-user-drag: none; -webkit-touch-callout: none; pointer-events: none; }'],
  ])('%s', (_label, snippet) => {
    expect(html).toContain(snippet);
  });

  // How an open copy tells whether a newer version is live (appUpdate.ts).
  test('is stamped with its build time', () => {
    expect(html).toMatch(/<meta name="build" content="\d{4}-\d\d-\d\dT[\d:]+Z"\/>/);
  });

  // iOS's startup image shows the mark; if the first page drew an empty space there, the mark blinked.
  test('the first page already shows the mark, before any script runs', () => {
    const splash = html.slice(html.indexOf('data-testid="auth-splash"'));
    expect(splash).toMatch(/^[^]*?<img[^>]*src="\/brand\/mark\.svg"[^>]*>/);
    expect(splash.indexOf('<img')).toBeLessThan(splash.indexOf('</div>'));
  });

  // In the installed iPhone app 100% is 62pt short of the screen, and so is 100dvh after the keyboard.
  it('is as tall as the screen', () => {
    const reset = html.indexOf('#root,body,html{height:100%}');
    expect(html.indexOf('@media (display-mode: standalone) { html, body, #root { height: 100lvh; } }')).toBeGreaterThan(reset);
    expect(reset).toBeGreaterThan(-1);
  });

  // iOS shows these while the installed app starts, instead of a white screen.
  it('has a startup image for each iPhone size', () => {
    const links = [...html.matchAll(/<link rel="apple-touch-startup-image" media="([^"]+)" href="([^"]+)"/g)];
    expect(links).toHaveLength(11);
    for (const [, media, href] of links) {
      expect(media).toMatch(/^screen and \(device-width: \d+px\) and \(device-height: \d+px\) and \(-webkit-device-pixel-ratio: [23]\) and \(orientation: portrait\)$/);
      expect(existsSync(join(__dirname, '../dist', href))).toBe(true);
    }
  });
});
