import { useSyncExternalStore } from "react";

/**
 * Whether a CSS media query matches, kept up to date when the window is resized; false during
 * server rendering and hydration, so both renders match.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
