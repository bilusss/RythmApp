import { useCallback, useEffect, useRef, useState } from 'react';
import { getCurrentCoords } from '../api/location';

const FRESH_MS = 60 * 1000;

/**
 * Reads the position as soon as the check-in opens, so saving usually does not wait for GPS.
 * `resolve()` gives the coordinates to save: a recent fix, otherwise a new one (falling back
 * to the older one), or null.
 */
export function useLocationCapture(enabled) {
  const [status, setStatus] = useState(enabled ? 'loading' : 'off');
  const last = useRef(null);
  const pending = useRef(null);
  const mounted = useRef(true);

  const capture = useCallback(() => {
    pending.current ??= getCurrentCoords().then((coords) => {
      pending.current = null;
      if (coords) last.current = { coords, at: Date.now() };
      if (mounted.current) setStatus(last.current ? 'ready' : 'unavailable');
      return last.current?.coords ?? null;
    });
    return pending.current;
  }, []);

  useEffect(() => {
    mounted.current = true;
    if (enabled) capture();
    return () => {
      mounted.current = false;
    };
  }, [enabled, capture]);

  const resolve = useCallback(async () => {
    if (!enabled) return null;
    if (last.current && Date.now() - last.current.at < FRESH_MS) return last.current.coords;
    return capture();
  }, [enabled, capture]);

  return { status: enabled ? status : 'off', resolve };
}
