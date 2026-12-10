import type { Metadata } from "next";
import { Suspense } from "react";

import { FairCard } from "@/components/fair-card";
import { FairsOverviewMap } from "@/components/map/fairs-overview-map";
import { PageTitle, SectionTitle } from "@/components/page-title";
import { Container } from "@/components/ui/container";
import { getPublicFairs } from "@/lib/api/public";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).home.title };
}

async function FairList() {
  const [locale, dict, fairs] = await Promise.all([getLocale(), getDictionary(), getPublicFairs()]);
  if (fairs.length === 0) return <p className="text-lg">{dict.home.noFairs}</p>;
  return (
    <div className="space-y-10">
      <FairsOverviewMap fairs={fairs} locale={locale} dict={dict} />
      <ul className="space-y-6">
        {fairs.map((fair) => (
          <li key={fair.slug}>
            <FairCard fair={fair} locale={locale} dict={dict} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function HomePage() {
  const dict = await getDictionary();
  return (
    <Container>
      <PageTitle intro={dict.home.intro}>{dict.home.title}</PageTitle>
      <section aria-labelledby="fairs-title">
        <SectionTitle id="fairs-title">{dict.home.fairsTitle}</SectionTitle>
        <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
          <FairList />
        </Suspense>
      </section>
    </Container>
  );
}
