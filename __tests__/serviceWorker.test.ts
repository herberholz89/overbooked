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
  for (const ext of ['js', 'html', 'ttf', 'png', 'svg']) expect(pattern).toContain(ext);
});

test('pages are fetched network first', () => {
  const rule = ruleFor(navigate('https://overbooked.web.app/decor'));
  expect(rule?.handler).toBe('NetworkFirst');
  expect(rule?.options.networkTimeoutSeconds).toBe(3);
});

test('page loads fall back to the cached app shell', () => {
  const rule = ruleFor(navigate('https://overbooked.web.app/book/abc'));
  expect(rule?.options.precacheFallback).toEqual({ fallbackURL: '/index.html' });
  expect(config.globPatterns.some((p) => p.includes('html'))).toBe(true);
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
(existsSync(swPath) ? test : test.skip)('the built worker precaches index.html and the entry bundle', () => {
  const sw = readFileSync(swPath, 'utf8');
  expect(sw).toContain('"index.html"');
  expect(sw).toMatch(/_expo\/static\/js\/web\/entry-[^"]+\.js/);
});
