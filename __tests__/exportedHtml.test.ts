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
  ])('%s', (_label, snippet) => {
    expect(html).toContain(snippet);
  });
});
