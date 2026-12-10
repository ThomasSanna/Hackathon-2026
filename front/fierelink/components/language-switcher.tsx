"use client";

import { usePathname } from "next/navigation";

import { type Locale, localeNames, locales } from "@/lib/i18n/config";

/** Same page in another language: only the first path segment changes. */
function localizedPath(pathname: string, locale: Locale): string {
  const [, , ...rest] = pathname.split("/");
  return `/${[locale, ...rest].join("/")}`;
}

function Links({
  label,
  current,
  href,
}: {
  label: string;
  current: Locale;
  href: (locale: Locale) => string;
}) {
  return (
    <nav aria-label={label}>
      <ul className="flex gap-1 text-base sm:gap-2 sm:text-lg">
        {locales.map((locale) => (
          <li key={locale}>
            {/* Plain links: the token-free URL is enough, and the page reloads in the new language. */}
            <a
              href={href(locale)}
              lang={locale}
              hrefLang={locale}
              aria-current={locale === current ? "true" : undefined}
              className="inline-flex min-h-12 items-center rounded-lg px-2 underline sm:px-3 aria-[current=true]:bg-secondary aria-[current=true]:text-text-dark aria-[current=true]:no-underline"
            >
              {localeNames[locale]}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function LanguageSwitcher({ label, current }: { label: string; current: Locale }) {
  const pathname = usePathname();
  return <Links label={label} current={current} href={(locale) => localizedPath(pathname, locale)} />;
}

/** Shown before the current path is known: links to each language's home page. */
export function LanguageLinks({ label, current }: { label: string; current: Locale }) {
  return <Links label={label} current={current} href={(locale) => `/${locale}`} />;
}
