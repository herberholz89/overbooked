import { isOffline, SEARCH_UNAVAILABLE, searchBooks } from '@/features/search/searchBooks';

const googleHit = { items: [{ id: 'g1', volumeInfo: { title: 'Dune' } }] };
const olHit = { docs: [{ key: '/works/OL1', title: 'Dune' }] };

type Reply = { ok: boolean; status: number; json: unknown } | Error;

function fakeFetch(google: Reply, openLibrary: Reply) {
  return jest.fn(async (input: RequestInfo | URL) => {
    const reply = String(input).includes('googleapis') ? google : openLibrary;
    if (reply instanceof Error) throw reply;
    return { ok: reply.ok, status: reply.status, json: async () => reply.json } as Response;
  });
}

const ok = (json: unknown): Reply => ({ ok: true, status: 200, json });

test('uses Google results when Google answers', async () => {
  const fetch = fakeFetch(ok(googleHit), ok(olHit));
  const results = await searchBooks('dune', { fetch, googleApiKey: 'k' });
  expect(results.map((r) => r.source)).toEqual(['google']);
  expect(fetch).toHaveBeenCalledTimes(1);
});

test('falls back to Open Library when Google is over quota (429)', async () => {
  const fetch = fakeFetch({ ok: false, status: 429, json: {} }, ok(olHit));
  expect((await searchBooks('dune', { fetch, googleApiKey: 'k' })).map((r) => r.source)).toEqual(['openlibrary']);
});

test('falls back when Google finds nothing', async () => {
  const fetch = fakeFetch(ok({ totalItems: 0 }), ok(olHit));
  expect((await searchBooks('dune', { fetch, googleApiKey: 'k' })).map((r) => r.source)).toEqual(['openlibrary']);
});

test("falls back when Google can't be reached", async () => {
  const fetch = fakeFetch(new TypeError('Network request failed'), ok(olHit));
  expect((await searchBooks('dune', { fetch, googleApiKey: 'k' })).map((r) => r.source)).toEqual(['openlibrary']);
});

test('says search is unavailable when both fail', async () => {
  const fetch = fakeFetch({ ok: false, status: 429, json: {} }, new TypeError('offline'));
  await expect(searchBooks('dune', { fetch, googleApiKey: 'k' })).rejects.toThrow(SEARCH_UNAVAILABLE);
});

test('a blank query searches nothing', async () => {
  const fetch = fakeFetch(ok(googleHit), ok(olHit));
  expect(await searchBooks('   ', { fetch })).toEqual([]);
  expect(fetch).not.toHaveBeenCalled();
});

test.each([undefined, ''])('with no Google key (%j) it asks only Open Library', async (googleApiKey) => {
  const fetch = fakeFetch(ok(googleHit), ok(olHit));
  const results = await searchBooks('dune', { fetch, googleApiKey });
  expect(results.map((r) => r.source)).toEqual(['openlibrary']);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(String(fetch.mock.calls[0][0])).toContain('openlibrary.org');
});

test('with no Google key, an Open Library failure says search is unavailable', async () => {
  const fetch = fakeFetch(ok(googleHit), new TypeError('offline'));
  await expect(searchBooks('dune', { fetch })).rejects.toThrow(SEARCH_UNAVAILABLE);
});

describe('isOffline', () => {
  const setOnLine = (value: boolean | undefined) =>
    Object.defineProperty(globalThis.navigator, 'onLine', { configurable: true, get: () => value });
  afterEach(() => setOnLine(undefined));

  test('follows navigator.onLine', () => {
    setOnLine(false);
    expect(isOffline()).toBe(true);
    setOnLine(true);
    expect(isOffline()).toBe(false);
  });

  test('is false where there is no onLine (native)', () => {
    setOnLine(undefined);
    expect(isOffline()).toBe(false);
  });
});
