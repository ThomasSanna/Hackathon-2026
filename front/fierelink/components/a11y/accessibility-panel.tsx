"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type TextScale = "normal" | "large" | "xlarge";
type ColorblindMode = "none" | "protanopia" | "deuteranopia" | "tritanopia";
type ContrastMode = "normal" | "dark" | "light";

type A11yPrefs = {
  scale: TextScale;
  dyslexia: boolean;
  colorblind: ColorblindMode;
  contrast: ContrastMode;
};

const STORAGE_KEY = "fierelink:a11y:v1";

const DEFAULT_PREFS: A11yPrefs = {
  scale: "normal",
  dyslexia: false,
  colorblind: "none",
  contrast: "normal",
};

const SCALE_FONT_SIZE: Record<TextScale, string> = {
  normal: "112.5%",
  large: "135%",
  xlarge: "157.5%",
};

function applyPrefs(prefs: A11yPrefs) {
  const root = document.documentElement;
  root.style.fontSize = SCALE_FONT_SIZE[prefs.scale];
  root.classList.toggle("a11y-dyslexia", prefs.dyslexia);
  root.classList.remove("a11y-contrast-dark", "a11y-contrast-light");
  if (prefs.contrast === "dark") root.classList.add("a11y-contrast-dark");
  if (prefs.contrast === "light") root.classList.add("a11y-contrast-light");
  root.classList.remove("a11y-cb-protanopia", "a11y-cb-deuteranopia", "a11y-cb-tritanopia");
  if (prefs.colorblind !== "none") root.classList.add(`a11y-cb-${prefs.colorblind}`);
}

function loadPrefs(): A11yPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<A11yPrefs>;
    return {
      scale: parsed.scale === "large" || parsed.scale === "xlarge" ? parsed.scale : "normal",
      dyslexia: Boolean(parsed.dyslexia),
      colorblind:
        parsed.colorblind === "protanopia" ||
        parsed.colorblind === "deuteranopia" ||
        parsed.colorblind === "tritanopia"
          ? parsed.colorblind
          : "none",
      contrast: parsed.contrast === "dark" || parsed.contrast === "light" ? parsed.contrast : "normal",
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function samePrefs(a: A11yPrefs, b: A11yPrefs): boolean {
  return (
    a.scale === b.scale &&
    a.dyslexia === b.dyslexia &&
    a.colorblind === b.colorblind &&
    a.contrast === b.contrast
  );
}

function persistPrefs(next: A11yPrefs) {
  applyPrefs(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("fierelink:a11y-change"));
  } catch {
    // Ignore storage quota errors in private browsing.
  }
}

/**
 * Global "Confort & Vue" accessibility panel persisted in localStorage:
 * text size, dyslexia spacing, daltonism SVG filters, high contrast, and speech synthesis.
 */
export function AccessibilityPanel({
  locale,
  t,
  tone = "dark",
}: {
  locale: Locale;
  t: Dictionary["a11y"];
  tone?: "dark" | "light";
}) {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<A11yPrefs>(DEFAULT_PREFS);
  const [speaking, setSpeaking] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const stored = loadPrefs();
    applyPrefs(stored);
    // Sync initial localStorage state after hydration without synchronous cascade warning.
    const id = window.requestAnimationFrame(() => {
      setPrefs((prev) => (samePrefs(prev, stored) ? prev : stored));
      setSpeechSupported("speechSynthesis" in window);
    });
    const onExternalChange = () => {
      const latest = loadPrefs();
      applyPrefs(latest);
      setPrefs((prev) => (samePrefs(prev, latest) ? prev : latest));
    };
    window.addEventListener("fierelink:a11y-change", onExternalChange);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener("fierelink:a11y-change", onExternalChange);
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  function updatePrefs(next: A11yPrefs) {
    setPrefs(next);
    persistPrefs(next);
  }

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function toggleSpeech() {
    if (!("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const main = document.getElementById("main");
    const content = (main?.innerText ?? document.body.innerText).trim();
    if (!content) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(content);
    utterance.lang = locale === "en" ? "en-GB" : locale === "it" ? "it-IT" : "fr-FR";
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  function optionClass(active: boolean) {
    return active
      ? "inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-[12px] bg-primary px-4 py-2.5 text-base font-bold text-white"
      : "inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-[12px] border border-track bg-bg-main px-4 py-2.5 text-base font-semibold text-text-dark hover:border-primary hover:bg-violet-soft";
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={
          tone === "light"
            ? "inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[10px] border border-track bg-bg-surface px-3 py-1.5 text-sm font-bold text-primary transition-colors hover:bg-violet-soft"
            : "inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-[10px] bg-white/15 px-3.5 py-2 text-base font-bold text-white transition-colors hover:bg-white/25"
        }
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <span>{t.button}</span>
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/65 p-4"
            onClick={(event) => {
              if (event.target === event.currentTarget) setOpen(false);
            }}
          >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="a11y-panel-title"
            className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-[24px] border border-track bg-bg-surface p-6 text-text-dark shadow-[0_20px_50px_rgba(40,18,58,0.28)]"
          >
            <div className="flex items-start justify-between gap-4 border-b-[1.5px] border-secondary pb-4">
              <div>
                <h2 id="a11y-panel-title" className="text-2xl font-bold text-text-dark">
                  {t.title}
                </h2>
                <p className="mt-1 text-base text-text-body">{t.intro}</p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-[46px] shrink-0 cursor-pointer items-center gap-2 rounded-[12px] border border-track bg-bg-main px-4 py-2 text-base font-bold text-text-dark hover:border-primary hover:bg-violet-soft"
              >
                <span aria-hidden="true">✕</span>
                <span>{t.close}</span>
              </button>
            </div>

            <div className="mt-6 space-y-6">
              <fieldset className="space-y-3">
                <legend className="text-lg font-bold text-text-dark">{t.textSize}</legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(
                    [
                      ["normal", t.sizeNormal],
                      ["large", t.sizeLarge],
                      ["xlarge", t.sizeXLarge],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={prefs.scale === value}
                      onClick={() => updatePrefs({ ...prefs, scale: value })}
                      className={optionClass(prefs.scale === value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="space-y-2 rounded-xl border-[1.5px] border-secondary bg-bg-main p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold text-text-dark">{t.dyslexia}</p>
                    <p className="text-base text-text-body">{t.dyslexiaHint}</p>
                  </div>
                  <button
                    type="button"
                    aria-pressed={prefs.dyslexia}
                    onClick={() => updatePrefs({ ...prefs, dyslexia: !prefs.dyslexia })}
                    className={optionClass(prefs.dyslexia)}
                  >
                    {prefs.dyslexia ? t.dyslexiaOn : t.dyslexiaOff}
                  </button>
                </div>
              </div>

              <fieldset className="space-y-3">
                <legend className="text-lg font-bold text-text-dark">{t.colorblind}</legend>
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      ["none", t.cbNone],
                      ["protanopia", t.cbProtanopia],
                      ["deuteranopia", t.cbDeuteranopia],
                      ["tritanopia", t.cbTritanopia],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={prefs.colorblind === value}
                      onClick={() => updatePrefs({ ...prefs, colorblind: value })}
                      className={optionClass(prefs.colorblind === value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="space-y-3">
                <legend className="text-lg font-bold text-text-dark">{t.contrast}</legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(
                    [
                      ["normal", t.contrastNormal],
                      ["dark", t.contrastDark],
                      ["light", t.contrastLight],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={prefs.contrast === value}
                      onClick={() => updatePrefs({ ...prefs, contrast: value })}
                      className={optionClass(prefs.contrast === value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="space-y-3 rounded-xl border-[1.5px] border-secondary bg-bg-main p-4">
                <p className="text-lg font-bold text-text-dark">{t.speech}</p>
                {speechSupported ? (
                  <button
                    type="button"
                    onClick={toggleSpeech}
                    className={`${optionClass(speaking)} w-full gap-3`}
                  >
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                    </svg>
                    <span>{speaking ? t.speechStop : t.speechStart}</span>
                  </button>
                ) : (
                  <p className="text-base text-text-body">{t.speechUnsupported}</p>
                )}
              </div>

              <div className="flex flex-wrap justify-between gap-3 border-t-[1.5px] border-secondary pt-4">
                <button
                  type="button"
                  onClick={() => {
                    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
                    setSpeaking(false);
                    updatePrefs(DEFAULT_PREFS);
                  }}
                  className="inline-flex min-h-[48px] cursor-pointer items-center rounded-[12px] border border-track bg-bg-main px-5 py-2.5 text-base font-semibold text-text-dark hover:border-primary hover:bg-violet-soft"
                >
                  {t.reset}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex min-h-[52px] items-center rounded-lg bg-primary px-6 py-2.5 text-base font-bold text-text-light hover:bg-primary-dark"
                >
                  {t.close}
                </button>
              </div>
            </div>
          </div>
        </div>,
          document.body,
        )}
    </>
  );
}
