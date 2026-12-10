import Image from "next/image";
import { Suspense } from "react";

import { BackLink } from "@/components/back-link";
import { FairSideNav } from "@/components/dashboard/fair-side-nav";
import { StatusBadge } from "@/components/dashboard/shell";
import { FairDates } from "@/components/fair-card";
import { ButtonLink } from "@/components/ui/button";
import { Bunting } from "@/components/ui/bunting";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { api } from "@/lib/api/client";
import { daysBetween, fairDay, requestTime } from "@/lib/fair-time";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { fill, localized } from "@/lib/i18n/format";
import { expectData, requireUser } from "@/lib/session";

type Props = LayoutProps<"/[lang]/dashboard/fairs/[id]">;
type Dictionary = Awaited<ReturnType<typeof getDictionary>>;

/** "In 12 days", "Tomorrow", "Today", "Under way", or nothing once the fair is over. */
function countdown(start: string, end: string, t: Dictionary["dashboard"]): string | undefined {
  const today = fairDay(requestTime().toISOString());
  if (today > end) return undefined;
  if (today >= start) return today === start ? t.countdownToday : t.countdownLive;
  const days = daysBetween(today, start).length - 1;
  return days === 1 ? t.countdownTomorrow : fill(t.countdownDays, { days });
}

async function FairBanner({ params }: { params: Props["params"] }) {
  const [{ id }, locale, dict] = await Promise.all([params, getLocale(), getDictionary()]);
  const t = dict.dashboard;
  const { headers } = await requireUser(locale);
  const fair = expectData(
    await api.GET("/api/v1/fairs/{item_id}", { headers, params: { path: { item_id: id } } }),
    locale,
  );
  const name = localized(fair.name, locale);
  const soon = countdown(fair.start_date, fair.end_date, t);

  return (
    // Printed pages (booklet list, QR code) carry their own title.
    <div className="print:hidden">
      <BackLink href={`/${locale}/dashboard`}>{t.backToDashboard}</BackLink>
      <header className="relative isolate overflow-hidden rounded-3xl bg-primary shadow-card">
        {fair.has_cover_image ? (
          <Image
            src={`/api/dashboard/fairs/${fair.id}/cover`}
            alt=""
            fill
            unoptimized
            priority
            sizes="(min-width: 80rem) 80rem, 100vw"
            className="-z-20 object-cover"
          />
        ) : (
          <div aria-hidden="true" className="absolute inset-0 -z-20 bg-linear-to-br from-primary to-night" />
        )}
        <div aria-hidden="true" className="absolute inset-0 -z-10 photo-veil" />
        <Bunting size="sm" palette="light" count={28} className="absolute inset-x-0 top-0" />
        <div className="flex min-h-56 flex-col justify-end gap-4 px-5 pt-14 pb-6 sm:px-8 md:flex-row md:items-end md:justify-between">
          <div className="animate-rise">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone={fair.status === "live" ? "success" : "primary"}>
                {dict.enums.fairStatus[fair.status]}
              </StatusBadge>
              {soon && (
                <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-secondary px-3 text-base font-bold text-text-dark">
                  <Icon name="clock" className="size-5" />
                  {soon}
                </span>
              )}
            </div>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-text-light drop-shadow sm:text-4xl">
              {name}
            </h1>
            <p className="mt-2 flex items-center gap-2 text-lg font-semibold text-text-light">
              <Icon name="calendar" className="size-5 shrink-0" />
              <FairDates start={fair.start_date} end={fair.end_date} locale={locale} template={dict.common.dateRange} />
            </p>
          </div>
          {fair.status !== "draft" && (
            <ButtonLink href={`/${locale}/fairs/${fair.slug}`} variant="accent">
              {t.viewPublicPage}
            </ButtonLink>
          )}
        </div>
      </header>
    </div>
  );
}

async function FairMenu({ params }: { params: Props["params"] }) {
  const [{ id }, locale, dict] = await Promise.all([params, getLocale(), getDictionary()]);
  const t = dict.dashboard;
  const base = `/${locale}/dashboard/fairs/${id}`;
  return (
    <FairSideNav
      label={t.fairNavLabel}
      toggleLabel={t.fairNavToggle}
      groups={[
        {
          label: t.navGroupPrepare,
          items: [
            { href: base, label: t.navOverview, icon: "home", exact: true },
            { href: `${base}/settings`, label: t.navSettings, icon: "settings" },
            { href: `${base}/map`, label: t.navMap, icon: "map" },
            { href: `${base}/program`, label: t.navProgram, icon: "calendar" },
          ],
        },
        {
          label: t.navGroupTeam,
          items: [
            { href: `${base}/volunteers`, label: dict.volunteers.navVolunteers, icon: "users" },
            { href: `${base}/shifts`, label: dict.volunteers.navShifts, icon: "clock" },
            { href: `${base}/tasks`, label: dict.volunteers.navTasks, icon: "checkSquare" },
          ],
        },
        {
          label: t.navGroupExhibitors,
          items: [
            { href: `${base}/exhibitors`, label: t.navExhibitors, icon: "store" },
            { href: `${base}/partners`, label: t.navPartners, icon: "handshake" },
            { href: `${base}/bookings`, label: t.navBookings, icon: "ticket" },
            { href: `${base}/orders`, label: dict.orders.nav, icon: "cart" },
          ],
        },
        {
          label: t.navGroupCommunicate,
          items: [
            { href: `${base}/communication`, label: t.navCommunication, icon: "megaphone" },
            { href: `${base}/surveys`, label: t.navSurveys, icon: "clipboard" },
          ],
        },
        {
          label: t.navGroupReview,
          items: [
            { href: `${base}/report`, label: dict.report.nav, icon: "report" },
            { href: `${base}/assistant`, label: dict.assistant.nav, icon: "bot" },
          ],
        },
      ]}
    />
  );
}

export default async function FairDashboardLayout({ children, params }: Props) {
  const dict = await getDictionary();
  return (
    <Container width="wide">
      <Suspense fallback={<p className="mb-6 text-lg">{dict.common.loading}</p>}>
        <FairBanner params={params} />
      </Suspense>
      <div className="mt-6 grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 print:mt-0 print:block">
        <aside className="lg:sticky lg:top-4 lg:self-start print:hidden">
          <Suspense fallback={null}>
            <FairMenu params={params} />
          </Suspense>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </Container>
  );
}
