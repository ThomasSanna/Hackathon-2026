import { Suspense } from "react";

import { BackLink } from "@/components/back-link";
import { FairNav } from "@/components/dashboard/fair-nav";
import { StatusBadge } from "@/components/dashboard/shell";
import { FairDates } from "@/components/fair-card";
import { ButtonLink } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { localized } from "@/lib/i18n/format";
import { expectData, requireUser } from "@/lib/session";

type Props = LayoutProps<"/[lang]/dashboard/fairs/[id]">;

async function FairHeader({ params }: { params: Props["params"] }) {
  const [{ id }, locale, dict] = await Promise.all([params, getLocale(), getDictionary()]);
  const t = dict.dashboard;
  const { headers } = await requireUser(locale);
  const fair = expectData(
    await api.GET("/api/v1/fairs/{item_id}", { headers, params: { path: { item_id: id } } }),
    locale,
  );
  const name = localized(fair.name, locale);
  const base = `/${locale}/dashboard/fairs/${fair.id}`;

  return (
    // Printed pages (booklet list, QR code) carry their own title.
    <div className="print:hidden">
      <BackLink href={`/${locale}/dashboard`}>{t.backToDashboard}</BackLink>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold text-text-dark">{name}</h1>
            <StatusBadge tone={fair.status === "live" ? "success" : "primary"}>
              {dict.enums.fairStatus[fair.status]}
            </StatusBadge>
          </div>
          <p className="mt-2 text-lg text-text-body">
            <FairDates
              start={fair.start_date}
              end={fair.end_date}
              locale={locale}
              template={dict.common.dateRange}
            />
          </p>
        </div>
        {fair.status !== "draft" && (
          <div className="print:hidden">
            <ButtonLink href={`/${locale}/fairs/${fair.slug}`} variant="secondary">
              {t.viewPublicPage}
            </ButtonLink>
          </div>
        )}
      </div>
      <FairNav
        label={t.fairNavLabel}
        items={[
          { href: base, label: t.navOverview, exact: true },
          { href: `${base}/settings`, label: t.navSettings },
          { href: `${base}/map`, label: t.navMap },
          { href: `${base}/exhibitors`, label: t.navExhibitors },
          { href: `${base}/program`, label: t.navProgram },
          { href: `${base}/communication`, label: t.navCommunication },
          { href: `${base}/partners`, label: t.navPartners },
          { href: `${base}/bookings`, label: t.navBookings },
          { href: `${base}/surveys`, label: t.navSurveys },
          { href: `${base}/volunteers`, label: dict.volunteers.navVolunteers },
          { href: `${base}/shifts`, label: dict.volunteers.navShifts },
          { href: `${base}/tasks`, label: dict.volunteers.navTasks },
          { href: `${base}/orders`, label: dict.orders.nav },
          { href: `${base}/report`, label: dict.report.nav },
          { href: `${base}/assistant`, label: dict.assistant.nav },
        ]}
      />
    </div>
  );
}

export default async function FairDashboardLayout({ children, params }: Props) {
  const dict = await getDictionary();
  return (
    <>
      <Suspense fallback={<p className="mb-6 text-lg">{dict.common.loading}</p>}>
        <FairHeader params={params} />
      </Suspense>
      {children}
    </>
  );
}
