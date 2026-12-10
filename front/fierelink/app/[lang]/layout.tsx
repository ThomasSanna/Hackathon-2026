import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import Link from "next/link";
import Script from "next/script";
import { Suspense } from "react";

import { LanguageLinks, LanguageSwitcher } from "@/components/language-switcher";
import { TextSizeControl, textSizeScript } from "@/components/text-size";
import { Icon } from "@/components/ui/icon";
import { ANNOUNCER_ID } from "@/lib/announce";
import { locales } from "@/lib/i18n/config";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { PUBLIC_APP_URL } from "@/lib/public-url";

import "../globals.css";
import { PwaProvider } from "../pwa-provider";

// Designed for readers with low vision; self-hosted, so no request reaches Google.
const body = Atkinson_Hyperlegible_Next({
  variable: "--font-body",
  subsets: ["latin", "latin-ext"],
});

// Festive titles only (font-display), never running text.
const title = Bricolage_Grotesque({
  variable: "--font-title",
  subsets: ["latin", "latin-ext"],
  weight: ["700", "800"],
});

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return {
    metadataBase: new URL(PUBLIC_APP_URL),
    title: { default: dict.meta.title, template: `%s · ${dict.meta.title}` },
    description: dict.meta.description,
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const dict = await getDictionary();
  const t = dict.layout;
  return (
    <html lang={locale} className={`${body.variable} ${title.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Script id="text-size" strategy="beforeInteractive">
          {textSizeScript}
        </Script>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-secondary focus:px-4 focus:py-3 focus:text-lg focus:font-bold focus:text-text-dark"
        >
          {t.skipToContent}
        </a>
        <header className="border-b border-line bg-bg-main text-text-dark print:hidden">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
            <Link
              href={`/${locale}`}
              className="inline-flex min-h-12 items-center gap-2 font-display text-2xl font-extrabold text-primary"
            >
              <Icon name="flag" className="size-8 text-secondary-dark" />
              {dict.meta.title}
            </Link>
            <nav aria-label={t.mainNav} className="flex-1">
              <ul className="flex flex-wrap gap-1 text-lg font-bold">
                <li>
                  <Link
                    href={`/${locale}`}
                    className="inline-flex min-h-12 items-center gap-2 rounded-xl px-3 hover:bg-primary-light"
                  >
                    <Icon name="home" className="size-5 text-primary" />
                    {t.home}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/dashboard`}
                    className="inline-flex min-h-12 items-center gap-2 rounded-xl px-3 hover:bg-primary-light"
                  >
                    <Icon name="user" className="size-5 text-primary" />
                    {t.organizerSpace}
                  </Link>
                </li>
              </ul>
            </nav>
            <div className="flex flex-wrap items-center gap-3">
              <TextSizeControl
                label={t.textSize}
                names={{ normal: t.textSizeNormal, large: t.textSizeLarge, xlarge: t.textSizeXLarge }}
              />
              <Suspense fallback={<LanguageLinks label={t.language} current={locale} />}>
                <LanguageSwitcher label={t.language} current={locale} />
              </Suspense>
            </div>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="w-full flex-1 focus:shadow-none focus:outline-none">
          <PwaProvider>{children}</PwaProvider>
        </main>
        <footer className="border-t-4 border-secondary bg-cream print:hidden">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-base sm:px-6">
            <p className="inline-flex items-center gap-2">
              <Icon name="flag" className="size-5 text-primary" />
              {t.footer}
            </p>
            <Link href={`/${locale}/privacy`} className="inline-flex min-h-12 items-center underline">
              {t.privacy}
            </Link>
          </div>
        </footer>
        <div id={ANNOUNCER_ID} role="status" className="sr-only" />
      </body>
    </html>
  );
}
