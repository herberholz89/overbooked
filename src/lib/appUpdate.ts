import { useEffect, useRef } from 'react';

/** The parts of navigator.serviceWorker this needs. */
export type Workers = {
  controller: unknown;
  addEventListener: (type: 'controllerchange', listener: () => void) => void;
  removeEventListener: (type: 'controllerchange', listener: () => void) => void;
};

/**
 * Calls onUpdate when a new version of the app takes over this open copy. The first worker taking
 * over a fresh install isn't an update. Returns a function that stops watching.
 */
export function watchForUpdate(workers: Workers | undefined, onUpdate: () => void): () => void {
  if (!workers?.controller) return () => {};
  workers.addEventListener('controllerchange', onUpdate);
  return () => workers.removeEventListener('controllerchange', onUpdate);
}

const browserWorkers = (): Workers | undefined =>
  typeof navigator !== 'undefined' && 'serviceWorker' in navigator ? navigator.serviceWorker : undefined;

/** The live app page, straight from the network: the worker only answers page loads, not this. */
async function loadLivePage(): Promise<string> {
  const response = await fetch('/', { cache: 'no-store', signal: AbortSignal.timeout(3000) });
  if (!response.ok) throw new Error(`The live page answered ${response.status}`);
  return response.text();
}

const ownBuild = () => document.querySelector<HTMLMetaElement>('meta[name="build"]')?.content;

/** Whether this open copy is the version that's live, by the build time stamped in the page. When in doubt, no. */
export async function isLiveBuild(
  mine: string | undefined = ownBuild(),
  load: () => Promise<string> = loadLivePage,
): Promise<boolean> {
  if (!mine) return false;
  try {
    return (await load()).includes(`<meta name="build" content="${mine}"`);
  } catch {
    return false;
  }
}

const openPage = (path: string) => window.location.assign(path);

/**
 * After a deploy, a copy of the app left open (iOS resumes it rather than relaunching) is taken over
 * by the new version, which drops the old version's screen files. So the next screen change loads
 * that screen in the new version. Not at once: a reload mid-edit would lose what's being typed.
 *
 * A copy launched after the deploy is new already, though its worker still takes over a moment
 * later. That one just carries on.
 */
export function useReloadOnUpdate(
  pathname: string,
  workers: Workers | undefined = browserWorkers(),
  /** Given the path, since the address may not have changed yet when the screen has. */
  open: (path: string) => void = openPage,
  isLive: () => Promise<boolean> = isLiveBuild,
) {
  const live = useRef<Promise<boolean> | null>(null);
  const shownPath = useRef(pathname);

  useEffect(
    () =>
      watchForUpdate(workers, () => {
        live.current = isLive();
      }),
    [workers, isLive],
  );

  useEffect(() => {
    if (pathname === shownPath.current) return;
    shownPath.current = pathname;
    void live.current?.then((isNew) => {
      // Only for the last screen asked for while the answer was on its way.
      if (!isNew && shownPath.current === pathname) open(pathname);
    });
  }, [pathname, open]);
}
