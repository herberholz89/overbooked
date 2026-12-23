import { readFileSync } from 'fs';
import { join } from 'path';

type HeaderRule = { source?: string; regex?: string; headers: { key: string; value: string }[] };
type FirebaseJson = {
  hosting: {
    public: string;
    ignore?: string[];
    cleanUrls?: boolean;
    headers?: HeaderRule[];
    rewrites?: { source: string; destination: string }[];
  };
  firestore: { rules: string };
};

const config: FirebaseJson = JSON.parse(readFileSync(join(__dirname, '../firebase.json'), 'utf8'));

function cacheControl(source: string): string | undefined {
  const rule = config.hosting.headers?.find((h) => h.source === source);
  return rule?.headers.find((h) => h.key === 'Cache-Control')?.value;
}

test('serves the static web export', () => {
  expect(config.hosting.public).toBe('dist');
});

test('HTML is revalidated on every launch so a deploy is picked up', () => {
  expect(cacheControl('**/*.html')).toBe('no-cache');
});

test('page URLs without .html (/, /sign-in) are revalidated too', () => {
  const rule = config.hosting.headers?.find((h) => h.regex !== undefined);
  const pattern = new RegExp(rule?.regex ?? '$^');
  expect(rule?.headers.find((h) => h.key === 'Cache-Control')?.value).toBe('no-cache');
  expect(['/', '/sign-in', '/sign-up'].every((path) => pattern.test(path))).toBe(true);
  expect(pattern.test('/_expo/static/js/web/entry-abc.js')).toBe(false);
  expect(pattern.test('/icons/icon-192.png')).toBe(false);
});

test('routes like /sign-in serve their exported .html file', () => {
  expect(config.hosting.cleanUrls).toBe(true);
});

// Taps open a book inside the page, but a reload (or iOS reopening the installed app) asks the
// server for /book/<id>, and the export only has book/[id].html.
test("a book's page URL serves the exported book page", () => {
  expect(config.hosting.rewrites).toContainEqual({ source: '/book/*', destination: '/book/[id].html' });
});

test('the manifest is revalidated on every launch', () => {
  expect(cacheControl('/manifest.json')).toBe('no-cache');
});

test('hashed bundles are cached for a year', () => {
  expect(cacheControl('/_expo/static/**')).toBe('public, max-age=31536000, immutable');
});

test('deploys the Firestore rules file', () => {
  expect(config.firestore.rules).toBe('firestore.rules');
});

describe('deploy scripts', () => {
  const { scripts } = JSON.parse(readFileSync(join(__dirname, '../package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  };

  test('the web build stamps the build time and never points at the emulators', () => {
    expect(scripts['build:web']).toMatch(/EXPO_PUBLIC_BUILD_TIME=\$\(date -u \+%FT%TZ\)/);
    expect(scripts['build:web']).toContain('EXPO_PUBLIC_USE_EMULATORS=0');
    expect(scripts['build:web']).toContain('expo export -p web');
  });

  test("the web build serves the app's not-found page as 404.html", () => {
    expect(scripts['build:web']).toContain('&& cp dist/+not-found.html dist/404.html &&');
  });

  test('the web build ends by generating the service worker from dist', () => {
    expect(scripts['build:web']).toMatch(/&& workbox generateSW workbox-config\.js$/);
    // The worker's offline copy of the app page, made before the worker is generated.
    expect(scripts['build:web']).toContain('&& cp dist/index.html dist/offline.html && workbox generateSW');
  });

  test('deploy checks the project config, builds, then ships hosting and rules', () => {
    expect(scripts.deploy).toBe(
      'node scripts/checkDeployConfig.js && npm run build:web && firebase deploy --only hosting,firestore:rules',
    );
  });
});

// Expo exports package assets (like the header's back arrow) to dist/assets/node_modules/…,
// so a node_modules ignore rule silently leaves them off the site.
test('uploads assets Expo exports under assets/node_modules', () => {
  expect(config.hosting.ignore ?? []).not.toContain('**/node_modules/**');
});

test('the service worker is never cached, so a new one is found on the next launch', () => {
  expect(cacheControl('/sw.js')).toBe('no-cache');
});
