import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";

import { FairsOverviewMap } from "@/components/map/fairs-overview-map";
import { Bunting } from "@/components/ui/bunting";
import { Container } from "@/components/ui/container";
import { PhotoCredit } from "@/components/ui/photo-credit";
import { getPublicFairs } from "@/lib/api/public";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { photos } from "@/lib/photos";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).home.title };
}

async function FairExplorer() {
  const [locale, dict, fairs] = await Promise.all([getLocale(), getDictionary(), getPublicFairs()]);
  if (fairs.length === 0) return <p className="text-lg">{dict.home.noFairs}</p>;
  return <FairsOverviewMap fairs={fairs} locale={locale} dict={dict} />;
}

/**
 * Public home (doc/maquette-ui-ux): on large screens a fair photo welcomes the visitor; on
 * phones the title stays short so the map comes first, as the mockup asks.
 */
export default async function HomePage() {
  const dict = await getDictionary();
  const photo = photos.aregnoFoire;
  return (
    <Container width="wide">
      <section
        aria-labelledby="home-title"
        className="relative isolate mb-6 lg:mb-10 lg:flex lg:min-h-[22rem] lg:flex-col lg:justify-end lg:overflow-hidden lg:rounded-3xl lg:bg-night lg:px-10 lg:pt-16 lg:pb-6 lg:shadow-card"
      >
        <div aria-hidden="true" className="absolute inset-0 -z-10 hidden lg:block">
          <Image src={photo.src} alt="" fill priority sizes="80rem" className="object-cover object-[center_40%]" />
          <div className="absolute inset-0 bg-night/25" />
          <div className="absolute inset-0 photo-veil" />
          <Bunting size="md" palette="light" count={30} className="absolute inset-x-0 top-0" />
        </div>
        <h1
          id="home-title"
          className="animate-rise font-display text-3xl font-extrabold text-text-dark sm:text-4xl lg:text-5xl lg:text-text-light"
        >
          {dict.home.title}
        </h1>
        <p className="mt-2 max-w-2xl text-lg text-text-body lg:text-xl lg:text-text-light">{dict.home.intro}</p>
        <PhotoCredit photo={photo} label={dict.common.photoCredit} className="mt-6 hidden lg:block" />
      </section>
      <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
        <FairExplorer />
      </Suspense>
    </Container>
  );
}
