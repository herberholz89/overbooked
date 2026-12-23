import { act, renderHook } from '@testing-library/react-native';

import { useReloadOnUpdate, watchForUpdate } from '@/lib/appUpdate';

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
  async function setup() {
    const workers = fakeWorkers(true);
    const reload = jest.fn();
    const hook = await renderHook(({ path }: { path: string }) => useReloadOnUpdate(path, workers, reload), {
      initialProps: { path: '/' },
    });
    return { workers, reload, hook };
  }

  test('after an update, the next screen change reloads the app (old screens may be gone)', async () => {
    const { workers, reload, hook } = await setup();
    await act(async () => workers.takeOver());
    expect(reload).not.toHaveBeenCalled();
    await hook.rerender({ path: '/decor' });
    expect(reload).toHaveBeenCalledTimes(1);
  });

  test('no update, no reload', async () => {
    const { reload, hook } = await setup();
    await hook.rerender({ path: '/decor' });
    expect(reload).not.toHaveBeenCalled();
  });
});
