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
    ['never lets iOS pick up a picture', 'img { -webkit-user-drag: none; -webkit-touch-callout: none; pointer-events: none; }'],
  ])('%s', (_label, snippet) => {
    expect(html).toContain(snippet);
  });

  // In the installed iPhone app 100% is 62pt short of the screen, and so is 100dvh after the keyboard.
  it('is as tall as the screen', () => {
    const reset = html.indexOf('#root,body,html{height:100%}');
    expect(html.indexOf('@media (display-mode: standalone) { html, body, #root { height: 100lvh; } }')).toBeGreaterThan(reset);
    expect(reset).toBeGreaterThan(-1);
  });
});
