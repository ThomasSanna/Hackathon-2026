"use client";

import { useSyncExternalStore } from "react";

export const TEXT_SIZE_KEY = "fierelink-text-size";

const sizes = ["normal", "large", "xlarge"] as const;
type TextSize = (typeof sizes)[number];

/** Runs before the page is shown (root layout), so the chosen size never flickers. */
export const textSizeScript = `try{var s=localStorage.getItem("${TEXT_SIZE_KEY}");if(s==="large"||s==="xlarge")document.documentElement.dataset.textSize=s}catch(e){}`;

const listeners = new Set<() => void>();

function current(): TextSize {
  const value = document.documentElement.dataset.textSize;
  return value === "large" || value === "xlarge" ? value : "normal";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function choose(size: TextSize) {
  if (size === "normal") delete document.documentElement.dataset.textSize;
  else document.documentElement.dataset.textSize = size;
  try {
    localStorage.setItem(TEXT_SIZE_KEY, size);
  } catch {
    // Private browsing: the choice lasts until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

/** A / A+ / A++ buttons that enlarge every text of the site, remembered on this device. */
export function TextSizeControl({ label, names }: { label: string; names: Record<TextSize, string> }) {
  const active = useSyncExternalStore(subscribe, current, () => "normal" as TextSize);
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1 rounded-xl border-2 border-current/25 p-1">
      {sizes.map((size, index) => (
        <button
          key={size}
          type="button"
          onClick={() => choose(size)}
          aria-pressed={active === size}
          aria-label={`${"A" + "+".repeat(index)}, ${names[size]}`}
          className="min-h-11 min-w-11 rounded-lg px-2 font-bold transition-colors hover:bg-current/10 aria-pressed:bg-secondary aria-pressed:text-text-dark"
          style={{ fontSize: `${15 + index * 3}px` }}
        >
          {"A" + "+".repeat(index)}
        </button>
      ))}
    </div>
  );
}
