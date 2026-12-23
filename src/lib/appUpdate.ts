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

/**
 * After a deploy, a copy of the app left open (iOS resumes it rather than relaunching) is taken over
 * by the new version, which drops the old version's screen files. So the next screen change reloads
 * the app instead, which opens that screen in the new version. Not at once: a reload mid-edit would
 * lose what's being typed.
 */
export function useReloadOnUpdate(
  pathname: string,
  workers: Workers | undefined = browserWorkers(),
  reload: () => void = () => window.location.reload(),
) {
  const updated = useRef(false);
  const shownPath = useRef(pathname);

  useEffect(
    () =>
      watchForUpdate(workers, () => {
        updated.current = true;
      }),
    [workers],
  );

  useEffect(() => {
    if (pathname === shownPath.current) return;
    shownPath.current = pathname;
    if (updated.current) reload();
  }, [pathname, reload]);
}
