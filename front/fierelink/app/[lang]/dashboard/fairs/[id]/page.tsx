import type { Metadata } from "next";
import { Suspense } from "react";

import { FairProgress } from "@/components/dashboard/overview/fair-progress";
import { PriorityCards } from "@/components/dashboard/overview/priority-cards";
import { ShiftFill, type FillDay } from "@/components/dashboard/overview/shift-fill";
import { DashboardSection, EmptyState, StatCard, StatGrid, StatusBadge } from "@/components/dashboard/shell";
import { ButtonLink } from "@/components/ui/button";
import { timeRange } from "@/components/volunteers/shift-summary";
import { api } from "@/lib/api/client";
import { listAll } from "@/lib/api/lists";
import { daysBetween, fairDay, requestTime } from "@/lib/fair-time";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { fill, formatDate, formatMoney, localized } from "@/lib/i18n/format";
import { getFair, getSchedule, shiftPlace } from "@/lib/planning-data";
import { requireUser } from "@/lib/session";

type Props = PageProps<"/[lang]/dashboard/fairs/[id]">;

/** Pending items turn urgent this many days before the fair opens. */
const URGENT_DAYS = 21;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).dashboard.overviewTitle };
}

async function FairOverview({ params }: Props) {
  const [{ id }, locale, dict] = await Promise.all([params, getLocale(), getDictionary()]);
  const t = dict.dashboard;
  const { headers } = await requireUser(locale);
  const fairPath = { parent_id: id };
  const [fair, sites, registrations, pricingResult, schedule, orders, tasks, sponsorships] = await Promise.all([
    getFair(id, headers, locale),
    listAll(locale, (query) => api.GET("/api/v1/fairs/{parent_id}/sites", { headers, params: { path: fairPath, query } })),
    listAll(locale, (query) => api.GET("/api/v1/fairs/{parent_id}/registrations", { headers, params: { path: fairPath, query } })),
    api.GET("/api/v1/fairs/{fair_id}/pricing", { headers, params: { path: { fair_id: id } } }),
    getSchedule(id, headers, locale),
    listAll(locale, (query) => api.GET("/api/v1/fairs/{parent_id}/orders", { headers, params: { path: fairPath, query } })),
    listAll(locale, (query) => api.GET("/api/v1/fairs/{parent_id}/tasks", { headers, params: { path: fairPath, query } })),
    listAll(locale, (query) =>
      api.GET("/api/v1/fairs/{parent_id}/sponsorships", { headers, params: { path: fairPath, query } }),
    ),
  ]);
  const zones = (
    await Promise.all(
      sites.map((site) =>
        listAll(locale, (query) =>
          api.GET("/api/v1/sites/{parent_id}/zones", { headers, params: { path: { parent_id: site.id }, query } }),
        ),
      ),
    )
  ).flat();
  const standsByZone = await Promise.all(
    zones.map((zone) =>
      listAll(locale, (query) =>
        api.GET("/api/v1/zones/{parent_id}/stands", { headers, params: { path: { parent_id: zone.id }, query } }),
      ),
    ),
  );
  const standsCount = standsByZone.reduce((sum, list) => sum + list.length, 0);

  const count = (status: (typeof registrations)[number]["status"]) =>
    registrations.filter((registration) => registration.status === status).length;
  const toReview = count("submitted");
  const toCallBack = count("to_call_back");
  const confirmed = count("confirmed");
  const pricing = pricingResult.response.ok ? pricingResult.data : undefined;
  const today = fairDay(requestTime().toISOString());
  const base = `/${locale}/dashboard/fairs/${id}`;

  const steps = [
    { label: t.stepDescription, done: Boolean(localized(fair.description, locale)), href: `${base}/settings#fair-general` },
    { label: t.stepCover, done: fair.has_cover_image, href: `${base}/settings#fair-cover` },
    { label: t.stepPricing, done: Boolean(pricing), href: `${base}/settings#fair-pricing` },
    { label: t.stepStands, done: standsCount > 0, href: `${base}/map` },
    { label: t.stepOpen, done: fair.status !== "draft", href: `${base}/settings#fair-general` },
    { label: t.stepExhibitors, done: confirmed > 0, href: `${base}/exhibitors` },
    { label: t.stepProgram, done: Boolean(fair.program_published_at), href: `${base}/program` },
    { label: t.stepShifts, done: schedule.shifts.length > 0, href: `${base}/shifts` },
    {
      label: t.stepNoGaps,
      done: schedule.shifts.length > 0 && schedule.missing_total === 0,
      href: `${base}/shifts`,
    },
  ];

  const daysLeft = today < fair.start_date ? daysBetween(today, fair.start_date).length - 1 : 0;
  const urgent = today <= fair.end_date && daysLeft <= URGENT_DAYS;
  const priorities = [
    { icon: "user", count: toReview, label: t.priorityToReview, action: t.priorityReview, href: `${base}/exhibitors?filter=submitted` },
    { icon: "bell", count: toCallBack, label: t.priorityToCallBack, action: t.priorityCallBack, href: `${base}/exhibitors?filter=to_call_back` },
    { icon: "users", count: schedule.shifts_with_gaps, label: t.priorityShiftGaps, action: t.priorityFill, href: `${base}/shifts` },
    {
      icon: "checkSquare",
      count: tasks.filter((task) => task.status !== "done" && task.due_date !== null && task.due_date < today).length,
      label: t.priorityLateTasks,
      action: t.priorityOpen,
      href: `${base}/tasks`,
    },
    {
      icon: "cart",
      count: orders.filter((order) => order.status === "to_order").length,
      label: t.priorityToOrder,
      action: t.priorityOpen,
      href: `${base}/orders`,
    },
    {
      icon: "handshake",
      count: sponsorships.filter((sponsorship) => sponsorship.status === "requested").length,
      label: t.prioritySponsorRequests,
      action: t.priorityAnswer,
      href: `${base}/partners`,
    },
  ] as const;

  const days = new Map<string, FillDay>();
  const ordered = [...schedule.shifts].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  for (const shift of ordered) {
    const day = fairDay(shift.starts_at);
    const entry = days.get(day) ?? { day, label: formatDate(day, locale), shifts: [] };
    entry.shifts.push({
      id: shift.id,
      time: timeRange(shift, locale, dict.volunteers),
      title: localized(shift.title, locale),
      place: shiftPlace(shift, locale),
      active: shift.active_count,
      required: shift.required_count,
      missing: shift.missing_count,
    });
    days.set(day, entry);
  }

  return (
    <>
      <DashboardSection id="overview-priorities" title={t.prioritiesTitle} intro={t.prioritiesIntro}>
        <PriorityCards
          items={[...priorities]}
          urgent={urgent}
          urgentLabel={t.urgent}
          emptyLabel={t.prioritiesEmpty}
        />
      </DashboardSection>

      <DashboardSection id="overview-progress" title={t.progressTitle} intro={t.progressIntro}>
        <FairProgress
          steps={steps}
          summary={fill(t.progressSummary, { done: steps.filter((step) => step.done).length, total: steps.length })}
          doneLabel={t.stepDone}
          todoLabel={t.stepTodo}
          nextLabel={(step) => fill(t.nextStep, { step })}
          allDoneLabel={t.progressAllDone}
        />
      </DashboardSection>

      <DashboardSection
        id="overview-shifts"
        title={t.fillTitle}
        intro={t.fillIntro}
        action={
          <ButtonLink href={`${base}/shifts`} variant="secondary">
            {dict.volunteers.navShifts}
          </ButtonLink>
        }
      >
        {days.size === 0 ? (
          <EmptyState
            icon="clock"
            message={dict.volunteers.noShifts}
            action={<ButtonLink href={`${base}/shifts/suggestions`}>{dict.volunteers.suggestShifts}</ButtonLink>}
          />
        ) : (
          <ShiftFill
            days={[...days.values()]}
            shiftsHref={`${base}/shifts`}
            labels={{
              tabs: t.fillTabs,
              count: dict.volunteers.headcount,
              full: t.fillFull,
              missing: t.fillMissing,
              dayGaps: t.fillDayGaps,
              dayFull: t.fillDayFull,
            }}
          />
        )}
      </DashboardSection>

      <DashboardSection
        id="overview-stats"
        title={t.overviewTitle}
        action={
          <StatusBadge tone={pricing ? "success" : "warning"}>
            {pricing ? `${t.pricingConfigured} (${formatMoney(pricing.base_fee, locale)})` : t.pricingMissing}
          </StatusBadge>
        }
      >
        <StatGrid>
          <StatCard label={t.statSites} value={sites.length} />
          <StatCard label={t.statZones} value={zones.length} />
          <StatCard label={t.statStands} value={standsCount} />
          <StatCard label={t.statRegistrations} value={registrations.length} tone="accent" />
          <StatCard label={t.statToReview} value={toReview} tone={toReview > 0 ? "warning" : "neutral"} />
          <StatCard label={t.statToCallBack} value={toCallBack} tone={toCallBack > 0 ? "warning" : "neutral"} />
          <StatCard label={t.statConfirmed} value={confirmed} />
        </StatGrid>
      </DashboardSection>
    </>
  );
}

export default async function FairOverviewPage(props: Props) {
  const dict = await getDictionary();
  return (
    <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
      <FairOverview {...props} />
    </Suspense>
  );
}
