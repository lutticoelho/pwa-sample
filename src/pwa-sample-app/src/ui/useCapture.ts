import { useContext, createContext, useEffect, useRef, useCallback } from 'react';

export const DemoVisible = createContext(true);
type Cleanup = (mounted: boolean) => void;

// A browser can grant a permission after the user has already left the demo.
// Invalidate that request and immediately release any device it returns.
export function useCapture() {
  const visible = useContext(DemoVisible);
  const cleanup = useRef<Cleanup>();
  const generation = useRef(0);
  const release = useCallback((mounted: boolean) => {
    generation.current++;
    const stop = cleanup.current;
    cleanup.current = undefined;
    stop?.(mounted);
  }, []);
  useEffect(() => () => release(false), [release]);
  useEffect(() => {
    if (!visible) release(true);
  }, [release, visible]);

  return useCallback(() => {
    release(true);
    const current = generation.current;
    return {
      active: () => current === generation.current,
      own(stop: Cleanup) {
        if (current === generation.current) cleanup.current = stop;
        else stop(false);
      },
    };
  }, [release]);
}
