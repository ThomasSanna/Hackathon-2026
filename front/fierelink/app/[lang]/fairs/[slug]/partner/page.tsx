import type { Metadata } from "next";
import { Suspense } from "react";

import { BackLink } from "@/components/back-link";
import { PartnerForm } from "@/components/forms/partner-form";
import { PageTitle, SectionTitle } from "@/components/page-title";
import { Notice } from "@/components/ui/notice";
import { getPublicFair } from "@/lib/api/public";
import { sponsorshipTypes } from "@/lib/enums";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { fill, formatMoney, localized } from "@/lib/i18n/format";

import { requestPartnership } from "../actions";

type Props = PageProps<"/[lang]/fairs/[slug]/partner">;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).partnerForm.title };
}

async function Content({ params }: Props) {
  const { slug } = await params;
  const [fair, locale, dict] = await Promise.all([getPublicFair(slug), getLocale(), getDictionary()]);
  const name = localized(fair.name, locale);
  const t = dict.partnerForm;
  const offers = fair.partnership_offers;
  return (
    <>
      <BackLink href={`/${locale}/fairs/${slug}`}>{name}</BackLink>
      <PageTitle intro={fill(t.intro, { fair: name })}>{t.title}</PageTitle>
      {fair.status === "archived" ? (
        <Notice>{dict.errors.fair_closed}</Notice>
      ) : (
        <>
          {offers.length > 0 && (
            <section aria-labelledby="offers" className="mb-10">
              <SectionTitle id="offers">{t.offers}</SectionTitle>
              <ul className="space-y-4">
                {offers.map((offer) => (
                  <li key={offer.code} className="rounded-xl border-2 border-secondary p-5">
                    <h3 className="text-xl font-bold text-text-dark">
                      {localized(offer.name, locale)} · {formatMoney(offer.price, locale)}
                    </h3>
                    {offer.benefits && <p className="mt-2 text-lg">{localized(offer.benefits, locale)}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <PartnerForm
            action={requestPartnership.bind(null, slug, locale)}
            t={t}
            common={dict.common}
            errors={dict.errors}
            offerOptions={[
              { value: "", label: t.noOffer },
              ...offers.map((offer) => ({
                value: offer.code,
                label: `${localized(offer.name, locale)} · ${formatMoney(offer.price, locale)}`,
              })),
            ]}
            typeOptions={sponsorshipTypes.map((value) => ({
              value,
              label: dict.enums.sponsorshipType[value],
            }))}
            privacyHref={`/${locale}/privacy`}
            privacyLabel={dict.layout.privacy}
          />
        </>
      )}
    </>
  );
}

export default async function PartnerPage(props: Props) {
  const dict = await getDictionary();
  return (
    <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
      <Content {...props} />
    </Suspense>
  );
}
