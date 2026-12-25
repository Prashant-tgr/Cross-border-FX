import { useEffect, useRef } from 'react';

// Loads now, then every `ms` while the tab is visible, and again when the tab is reopened.
export function useLive(load: () => Promise<unknown>, deps: unknown[] = [], ms = 15000) {
  const latest = useRef(load);
  latest.current = load;
  useEffect(() => {
    const run = () => {
      if (document.visibilityState === 'visible') void latest.current();
    };
    const first = window.setTimeout(run, 250);
    const timer = window.setInterval(run, ms);
    document.addEventListener('visibilitychange', run);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', run);
    };
  }, [ms, ...deps]);
}
