export const locales = ["fr", "it", "co"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fr";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

// Each language is named in itself in the language switcher.
export const localeNames: Record<Locale, string> = {
  fr: "Français",
  it: "Italiano",
  co: "Corsu",
};

// Corsican has little Intl data: dates and amounts follow French conventions.
export const intlLocales: Record<Locale, string> = {
  fr: "fr-FR",
  it: "it-IT",
  co: "fr-FR",
};

/** The given language if supported, else French: for values received from forms or URLs. */
export function toLocale(value: string): Locale {
  return isLocale(value) ? value : defaultLocale;
}
