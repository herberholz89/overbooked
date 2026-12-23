import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

type Rule = {
  urlPattern: RegExp | ((ctx: { request: { mode: string }; url: URL }) => boolean);
  handler: string;
  options: Record<string, unknown>;
};
type Config = {
  globPatterns: string[];
  skipWaiting: boolean;
  clientsClaim: boolean;
  runtimeCaching: Rule[];
};

// eslint-disable-next-line @typescript-eslint/no-require-imports
const config: Config = require('../workbox-config.js');

const navigate = (url: string) => ({ request: { mode: 'navigate' }, url: new URL(url) });
const fetchOf = (url: string) => ({ request: { mode: 'cors' }, url: new URL(url) });

function matches(rule: Rule, ctx: { request: { mode: string }; url: URL }): boolean {
  return rule.urlPattern instanceof RegExp ? rule.urlPattern.test(ctx.url.href) : rule.urlPattern(ctx);
}
const ruleFor = (ctx: { request: { mode: string }; url: URL }) => config.runtimeCaching.find((r) => matches(r, ctx));

test("precaches the app's files", () => {
  const pattern = config.globPatterns.join(',');
  for (const ext of ['js', 'ttf', 'png', 'svg']) expect(pattern).toContain(ext);
});

// A stored page would answer page loads before the network-first rule sees them (Workbox's precache
// route is registered first and maps / to index.html, /decor to decor.html), so a launch after a
// deploy would show the old version. Only offline.html is stored, and nothing navigates to it.
test('no page the app navigates to is precached, only the offline copy', () => {
  expect(config.globPatterns.filter((p) => p.includes('html'))).toEqual(['offline.html']);
});

test('pages are fetched network first', () => {
  const rule = ruleFor(navigate('https://overbooked.web.app/decor'));
  expect(rule?.handler).toBe('NetworkFirst');
  expect(rule?.options.networkTimeoutSeconds).toBe(3);
});

test('page loads fall back to the stored offline copy of the app', () => {
  const rule = ruleFor(navigate('https://overbooked.web.app/book/abc'));
  expect(rule?.options.precacheFallback).toEqual({ fallbackURL: '/offline.html' });
});

test('pages seen online are kept, but not without limit', () => {
  const rule = ruleFor(navigate('https://overbooked.web.app/book/abc'));
  expect(rule?.options.expiration).toEqual({ maxEntries: 50 });
});

test('the new worker takes over at once', () => {
  expect(config.skipWaiting).toBe(true);
  expect(config.clientsClaim).toBe(true);
});

test('covers are cached, search is not', () => {
  for (const url of ['https://covers.openlibrary.org/b/id/1-M.jpg', 'https://books.google.com/books/content?id=x']) {
    expect(ruleFor(fetchOf(url))?.handler).toBe('CacheFirst');
  }
  for (const url of [
    'https://openlibrary.org/search.json?q=dune',
    'https://www.googleapis.com/books/v1/volumes?q=dune',
    'https://firestore.googleapis.com/google.firestore.v1.Firestore/Listen/channel',
  ]) {
    expect(ruleFor(fetchOf(url))).toBeUndefined();
  }
});

const swPath = join(__dirname, '../dist/sw.js');
(existsSync(swPath) ? test : test.skip)('the built worker precaches the offline copy and the entry bundle, and no page', () => {
  const sw = readFileSync(swPath, 'utf8');
  expect(sw).toContain('"offline.html"');
  expect(sw).toMatch(/_expo\/static\/js\/web\/entry-[^"]+\.js/);
  const pages = [...sw.matchAll(/url:"([^"]+\.html)"/g)].map((m) => m[1]);
  expect(pages).toEqual(['offline.html']);
});

const offlinePath = join(__dirname, '../dist/offline.html');
(existsSync(offlinePath) ? test : test.skip)('the offline copy is the app page itself', () => {
  expect(readFileSync(offlinePath, 'utf8')).toBe(readFileSync(join(__dirname, '../dist/index.html'), 'utf8'));
});
