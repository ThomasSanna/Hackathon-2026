import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";

import { FairDates } from "@/components/fair-card";
import { FairPracticalInfo } from "@/components/fair-practical-info";
import { FairProgram } from "@/components/fair-program";
import { PublicFairMap } from "@/components/map/public-fair-map";
import { PageTitle, SectionTitle } from "@/components/page-title";
import { ShareButtons } from "@/components/share-buttons";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getPublicFair, getPublicFairs } from "@/lib/api/public";
import type { Locale } from "@/lib/i18n/config";
import { type Dictionary, getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { fill, formatDate, formatMoney, localized } from "@/lib/i18n/format";
import { PUBLIC_APP_URL } from "@/lib/public-url";

type Props = PageProps<"/[lang]/fairs/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [fair, locale, dict] = await Promise.all([getPublicFair(slug), getLocale(), getDictionary()]);
  const title = localized(fair.name, locale);
  const description =
    localized(fair.description, locale) || fill(dict.share.message, { name: title, dates: fairDates(fair, locale, dict) });
  // The preview image comes from opengraph-image.tsx next to this page.
  return {
    title,
    description,
    alternates: { canonical: `/${locale}/fairs/${slug}` },
    openGraph: { type: "website", title, description, url: `/${locale}/fairs/${slug}`, siteName: dict.meta.title },
    twitter: { card: "summary_large_image", title, description },
  };
}

function fairDates(fair: { start_date: string; end_date: string }, locale: Locale, dict: Dictionary) {
  return fill(dict.common.dateRange, {
    start: formatDate(fair.start_date, locale),
    end: formatDate(fair.end_date, locale),
  });
}

async function FairDetail({ params }: Props) {
  const { slug } = await params;
  const [fair, allFairs, locale, dict] = await Promise.all([
    getPublicFair(slug),
    getPublicFairs(),
    getLocale(),
    getDictionary(),
  ]);
  const base = `/${locale}/fairs/${slug}`;
  const partners = fair.partners.filter((partner) => partner.shown_on_website);
  const announcements = fair.announcements.filter((item) => item.audience === "public");

  return (
    <>
      <PageTitle intro={localized(fair.description, locale) || undefined}>
        {localized(fair.name, locale)}
      </PageTitle>
      {fair.has_cover_image && (
        <Image
          src={`/api/fairs/${slug}/cover`}
          alt=""
          width={1200}
          height={600}
          unoptimized
          priority
          className="mb-8 h-auto w-full rounded-xl"
        />
      )}
      <p className="text-xl font-semibold text-text-dark">
        <FairDates
          start={fair.start_date}
          end={fair.end_date}
          locale={locale}
          template={dict.common.dateRange}
        />
      </p>
      <p className="text-lg">{fill(dict.home.organizedBy, { name: fair.organization_name })}</p>

      <section aria-labelledby="actions" className="mt-10">
        <SectionTitle id="actions">{dict.fair.actions}</SectionTitle>
        {!fair.registrations_open && <p className="mb-4 text-lg">{dict.fair.registrationsClosed}</p>}
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap">
          {fair.registrations_open && (
            <ButtonLink href={`${base}/register`}>{dict.fair.register}</ButtonLink>
          )}
          {fair.status !== "archived" && (
            <ButtonLink href={`${base}/partner`} variant="secondary">
              {dict.fair.partner}
            </ButtonLink>
          )}
          {fair.entry_fee !== null && fair.status !== "archived" && (
            <ButtonLink href={`${base}/book`} variant="secondary">
              {dict.fair.book}
            </ButtonLink>
          )}
        </div>
        {fair.entry_fee !== null && (
          <p className="mt-4 text-lg">
            {fill(dict.fair.entryFee, { amount: formatMoney(fair.entry_fee, locale) })}
          </p>
        )}
      </section>

      <section aria-labelledby="share" className="mt-10">
        <SectionTitle id="share">{dict.share.title}</SectionTitle>
        <p className="mb-4 text-lg">{dict.share.intro}</p>
        <ShareButtons
          url={`${PUBLIC_APP_URL}${base}`}
          message={fill(dict.share.message, {
            name: localized(fair.name, locale),
            dates: fairDates(fair, locale, dict),
          })}
          t={dict.share}
          newTab={dict.common.newTab}
        />
      </section>

      {fair.sites.length > 0 && (
        <section aria-labelledby="places" className="mt-10">
          <SectionTitle id="places">{dict.fair.places}</SectionTitle>
          <ul className="space-y-2 text-lg">
            {fair.sites.map((site) => (
              <li key={site.id}>
                <span className="font-semibold">{site.name}</span>
                {site.address && ` · ${site.address}`}
              </li>
            ))}
          </ul>
        </section>
      )}

      {(fair.zones.some((zone) => zone.type !== "stands") || fair.sites.some((s) => s.latitude && s.longitude)) && (
        <section aria-labelledby="practical" className="mt-10">
          <SectionTitle id="practical">{dict.fair.practicalTitle}</SectionTitle>
          <FairPracticalInfo
            sites={fair.sites}
            zones={fair.zones}
            locale={locale}
            dict={dict}
            hasMap={fair.zones.length > 0 || fair.sites.some((s) => s.latitude && s.longitude)}
          />
        </section>
      )}

      {(fair.zones.length > 0 || fair.sites.some((s) => s.latitude && s.longitude)) && (
        <section aria-labelledby="fair-map" className="mt-10">
          <SectionTitle id="fair-map">{dict.fair.mapTitle}</SectionTitle>
          <PublicFairMap
            currentFairSlug={fair.slug}
            allFairs={allFairs}
            sites={fair.sites}
            zones={fair.zones}
            program={fair.program}
            partners={fair.partners}
            locale={locale}
            dict={dict}
          />
        </section>
      )}

      {announcements.length > 0 && (
        <section aria-labelledby="news" className="mt-10">
          <SectionTitle id="news">{dict.fair.news}</SectionTitle>
          <ul className="space-y-4">
            {announcements.map((item) => (
              <li key={item.id} className="rounded-xl border-2 border-secondary p-5">
                <h3 className="text-xl font-bold text-text-dark">{localized(item.title, locale)}</h3>
                <p className="mt-2 whitespace-pre-line text-lg">{localized(item.body, locale)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="program" className="mt-10">
        <SectionTitle id="program">{dict.fair.program}</SectionTitle>
        <FairProgram events={fair.program} locale={locale} dict={dict} />
      </section>

      {partners.length > 0 && (
        <section aria-labelledby="partners" className="mt-10">
          <SectionTitle id="partners">{dict.fair.partners}</SectionTitle>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {partners.map((partner) => (
              <li
                key={partner.sponsorship_id}
                className="flex flex-col items-center gap-2 rounded-xl border-2 border-secondary p-4 text-center"
              >
                {partner.has_logo && (
                  <Image
                    src={`/api/partners/${partner.sponsorship_id}/logo`}
                    alt={fill(dict.fair.logoOf, { name: partner.company_name })}
                    width={160}
                    height={96}
                    unoptimized
                    className="h-24 w-auto object-contain"
                  />
                )}
                <span className="text-lg font-semibold">{partner.company_name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {fair.local_offers.length > 0 && (
        <section aria-labelledby="local" className="mt-10">
          <SectionTitle id="local">{dict.fair.localOffers}</SectionTitle>
          <ul className="space-y-4">
            {fair.local_offers.map((offer) => (
              <li key={offer.id} className="text-lg">
                <span className="font-semibold">{offer.name}</span> ·{" "}
                {dict.enums.localOfferType[offer.type]}
                {offer.description && (
                  <span className="block whitespace-pre-line">{localized(offer.description, locale)}</span>
                )}
                {offer.address &&<span className="block">{offer.address}</span>}
                {offer.phone && (
                  <a href={`tel:${offer.phone}`} className="block underline">
                    {offer.phone}
                  </a>
                )}
                {offer.url && (
                  <a href={offer.url} className="block underline" rel="noopener noreferrer">
                    {offer.url}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export default async function FairPage(props: Props) {
  const dict = await getDictionary();
  return (
    <Container>
      <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
        <FairDetail {...props} />
      </Suspense>
    </Container>
  );
}
