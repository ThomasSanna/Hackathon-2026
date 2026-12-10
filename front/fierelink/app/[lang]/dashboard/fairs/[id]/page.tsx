import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BackLink } from "@/components/back-link";
import { PageTitle } from "@/components/page-title";
import { api } from "@/lib/api/client";
import { allPages } from "@/lib/api/pages";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { intlLocales } from "@/lib/i18n/config";
import { fill, formatMoney, formatNumber, formatShortDate, localized } from "@/lib/i18n/format";
import { expectData, requireUser } from "@/lib/session";

type Props = PageProps<"/[lang]/dashboard/fairs/[id]">;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).dashboard.registrations };
}

async function Registrations({ params }: Props) {
  const [{ id }, locale, dict] = await Promise.all([params, getLocale(), getDictionary()]);
  const t = dict.dashboard;
  const { headers } = await requireUser(locale);
  const [fair, registrations, exhibitors] = await Promise.all([
    api.GET("/api/v1/fairs/{item_id}", { headers, params: { path: { item_id: id } } }),
    allPages(async (limit, offset) =>
      expectData(
        await api.GET("/api/v1/fairs/{parent_id}/registrations", {
          headers,
          params: { path: { parent_id: id }, query: { limit, offset } },
        }),
        locale,
      ),
    ),
    // Organizers see the exhibitors registered at their own fairs only.
    allPages(async (limit, offset) =>
      expectData(await api.GET("/api/v1/exhibitors", { headers, params: { query: { limit, offset } } }), locale),
    ),
  ]);
  const name = localized(expectData(fair, locale).name, locale);
  const companies = new Map(exhibitors.map((exhibitor) => [exhibitor.id, exhibitor.company_name]));
  const rows = registrations
    .map((registration) => ({ ...registration, company: companies.get(registration.exhibitor_id) ?? "" }))
    .sort((a, b) => a.company.localeCompare(b.company, intlLocales[locale]));

  return (
    <>
      <BackLink href={`/${locale}/dashboard`}>{t.backToDashboard}</BackLink>
      <PageTitle intro={fill(t.summary, { count: rows.length })}>{`${t.registrations} · ${name}`}</PageTitle>
      {rows.length === 0 ? (
        <p className="text-lg">{t.noRegistrations}</p>
      ) : (
        // Wide tables scroll sideways on phones; the region can be reached and scrolled by keyboard.
        <div role="region" aria-labelledby="registrations-caption" tabIndex={0} className="overflow-x-auto">
          <table className="w-full min-w-[48rem] border-collapse text-left text-lg">
            <caption id="registrations-caption" className="sr-only">
              {`${t.registrations} · ${name}`}
            </caption>
            <thead>
              <tr className="border-b-2 border-text-dark">
                <th scope="col" className="p-3">{t.company}</th>
                <th scope="col" className="p-3">{t.status}</th>
                <th scope="col" className="p-3">{t.meters}</th>
                <th scope="col" className="p-3">{t.electricity}</th>
                <th scope="col" className="p-3">{t.fee}</th>
                <th scope="col" className="p-3">{t.submittedAt}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-secondary">
                  <th scope="row" className="p-3 font-semibold">
                    <Link
                      href={`/${locale}/dashboard/registrations/${row.id}`}
                      aria-label={fill(t.details, { name: row.company })}
                      className="text-primary underline"
                    >
                      {row.company}
                    </Link>
                  </th>
                  <td className="p-3">{dict.enums.registrationStatus[row.status]}</td>
                  <td className="p-3">{formatNumber(row.linear_meters, locale)}</td>
                  <td className="p-3">{row.needs_electricity ? dict.common.yes : dict.common.no}</td>
                  <td className="p-3">{row.fee_amount ? formatMoney(row.fee_amount, locale) : ""}</td>
                  <td className="p-3">{row.submitted_at ? formatShortDate(row.submitted_at, locale) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default async function FairRegistrationsPage(props: Props) {
  const dict = await getDictionary();
  return (
    <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
      <Registrations {...props} />
    </Suspense>
  );
}
