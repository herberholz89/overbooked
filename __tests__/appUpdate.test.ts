import { act, renderHook } from '@testing-library/react-native';

import { isLiveBuild, useReloadOnUpdate, watchForUpdate } from '@/lib/appUpdate';

/** A stand-in for navigator.serviceWorker: a controller, and controllerchange listeners. */
function fakeWorkers(controlled: boolean) {
  const listeners: (() => void)[] = [];
  return {
    controller: controlled ? {} : null,
    addEventListener: (_: 'controllerchange', fn: () => void) => listeners.push(fn),
    removeEventListener: (_: 'controllerchange', fn: () => void) => listeners.splice(listeners.indexOf(fn), 1),
    takeOver: () => listeners.forEach((fn) => fn()),
    listeners,
  };
}

test('a new version taking over an open app counts as an update', () => {
  const workers = fakeWorkers(true);
  const onUpdate = jest.fn();
  watchForUpdate(workers, onUpdate);
  workers.takeOver();
  expect(onUpdate).toHaveBeenCalledTimes(1);
});

test("the first worker taking over a new install isn't an update", () => {
  const workers = fakeWorkers(false);
  const onUpdate = jest.fn();
  watchForUpdate(workers, onUpdate);
  workers.takeOver();
  expect(onUpdate).not.toHaveBeenCalled();
});

test('stops listening when unwatched', () => {
  const workers = fakeWorkers(true);
  const stop = watchForUpdate(workers, jest.fn());
  stop();
  expect(workers.listeners).toHaveLength(0);
});

test('nothing to watch without service workers', () => {
  expect(() => watchForUpdate(undefined, jest.fn())()).not.toThrow();
});

describe('useReloadOnUpdate', () => {
  async function setup(isLive: () => Promise<boolean>) {
    const workers = fakeWorkers(true);
    const open = jest.fn();
    const hook = await renderHook(({ path }: { path: string }) => useReloadOnUpdate(path, workers, open, isLive), {
      initialProps: { path: '/' },
    });
    return { workers, open, hook };
  }

  // A plain reload ran before the address changed, so it showed the old screen again and the tap was lost.
  test('an old copy opens the screen that was asked for in the new version', async () => {
    const { workers, open, hook } = await setup(async () => false);
    await act(async () => workers.takeOver());
    expect(open).not.toHaveBeenCalled();
    await hook.rerender({ path: '/book/a' });
    expect(open.mock.calls).toEqual([['/book/a']]);
  });

  // Launched after a deploy, the app is already new; only the stored files catch up a moment later.
  test('a copy that is already the new version never reloads', async () => {
    const { workers, open, hook } = await setup(async () => true);
    await act(async () => workers.takeOver());
    await hook.rerender({ path: '/book/a' });
    await hook.rerender({ path: '/decor' });
    expect(open).not.toHaveBeenCalled();
  });

  test('a tap before the version is known waits for it, then opens the latest screen once', async () => {
    let answer: (live: boolean) => void = () => {};
    const { workers, open, hook } = await setup(() => new Promise((resolve) => (answer = resolve)));
    await act(async () => workers.takeOver());
    await hook.rerender({ path: '/book/a' });
    await hook.rerender({ path: '/decor' });
    expect(open).not.toHaveBeenCalled();
    await act(async () => answer(false));
    expect(open.mock.calls).toEqual([['/decor']]);
  });

  test('no update, no reload', async () => {
    const { open, hook } = await setup(async () => false);
    await hook.rerender({ path: '/decor' });
    expect(open).not.toHaveBeenCalled();
  });
});

describe('isLiveBuild', () => {
  const page = (build: string) => `<html><head><meta name="build" content="${build}"/></head></html>`;

  test.each([
    ['the same build', '2026-12-23T22:00:00Z', async () => page('2026-12-23T22:00:00Z'), true],
    ['a newer build', '2026-12-23T22:00:00Z', async () => page('2026-12-24T09:00:00Z'), false],
    ['a page with no stamp of its own', '', async () => page('2026-12-24T09:00:00Z'), false],
    ['a live page with no stamp', '2026-12-23T22:00:00Z', async () => '<html></html>', false],
    ['no connection', '2026-12-23T22:00:00Z', () => Promise.reject(new Error('offline')), false],
  ])('%s', async (_name, mine, load, expected) => {
    expect(await isLiveBuild(mine, load)).toBe(expected);
  });
});
