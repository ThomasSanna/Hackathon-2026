import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";

import { LanguageLinks, LanguageSwitcher } from "@/components/language-switcher";
import { ANNOUNCER_ID } from "@/lib/announce";
import { locales } from "@/lib/i18n/config";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { PUBLIC_APP_URL } from "@/lib/public-url";

import "../globals.css";
import { PwaProvider } from "../pwa-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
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
  return (
    <html lang={locale} className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-lg focus:bg-secondary focus:px-4 focus:py-3 focus:text-lg focus:font-bold focus:text-text-dark"
        >
          {dict.layout.skipToContent}
        </a>
        <header className="bg-primary text-text-light print:hidden">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4">
            <Link href={`/${locale}`} className="text-2xl font-bold">
              {dict.meta.title}
            </Link>
            <nav aria-label={dict.layout.mainNav}>
              <ul className="flex flex-wrap gap-x-6 gap-y-2 text-lg">
                <li>
                  <Link href={`/${locale}`} className="underline">
                    {dict.layout.home}
                  </Link>
                </li>
                <li>
                  <Link href={`/${locale}/dashboard`} className="underline">
                    {dict.layout.organizerSpace}
                  </Link>
                </li>
              </ul>
            </nav>
            <Suspense fallback={<LanguageLinks label={dict.layout.language} current={locale} />}>
              <LanguageSwitcher label={dict.layout.language} current={locale} />
            </Suspense>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
          <PwaProvider>{children}</PwaProvider>
        </main>
        <footer className="border-t-4 border-secondary print:hidden">
          <div className="mx-auto flex max-w-4xl flex-wrap justify-between gap-4 px-4 py-6 text-base">
            <p>{dict.layout.footer}</p>
            <Link href={`/${locale}/privacy`} className="underline">
              {dict.layout.privacy}
            </Link>
          </div>
        </footer>
        <div id={ANNOUNCER_ID} role="status" className="sr-only" />
      </body>
    </html>
  );
}
