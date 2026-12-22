"use client";

import { useCallback, useSyncExternalStore } from "react";

const EVENT = "tracechain-storage";
const cache = new Map<string, { raw: string | null; value: unknown }>();

/** Damaged or hand-edited storage must never take a page down with it. */
export function readStored<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return fallback;
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: unknown = fallback;
  if (raw !== null) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) === Array.isArray(fallback) && typeof parsed === typeof fallback)
        value = parsed;
    } catch {
      value = fallback;
    }
  }
  cache.set(key, { raw, value });
  return value as T;
}

export function writeStored<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(EVENT));
  return true;
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** `fallback` must be a stable reference (module constant). */
export function useStored<T>(key: string, fallback: T): [T, (value: T) => boolean] {
  const value = useSyncExternalStore(
    subscribe,
    () => readStored(key, fallback),
    () => fallback
  );
  const set = useCallback((v: T) => writeStored(key, v), [key]);
  return [value, set];
}
