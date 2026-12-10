import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BackLink } from "@/components/back-link";
import { type BadgeTone, DashboardSection, DetailCard, EmptyState, StatusBadge } from "@/components/dashboard/shell";
import { ActionButton } from "@/components/forms/action-button";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { MyShiftCard } from "@/components/volunteers/my-shift-card";
import { type OpenShiftItem, OpenShiftList } from "@/components/volunteers/open-shift-list";
import { timeRange } from "@/components/volunteers/shift-summary";
import { VolunteerBadges } from "@/components/volunteers/volunteer-badges";
import { type HeroCountdown, NextShiftCard, VolunteerHero } from "@/components/volunteers/volunteer-hero";
import { api } from "@/lib/api/client";
import type { Schemas } from "@/lib/api/types";
import { daysBetween, FAIR_TIME_ZONE, fairDay, requestTime } from "@/lib/fair-time";
import { intlLocales } from "@/lib/i18n/config";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { fill, formatDate, formatNumber, localized } from "@/lib/i18n/format";
import { photos } from "@/lib/photos";
import { expectData, requireUser } from "@/lib/session";
import { EARLY_HOUR, nextShift, PILLAR_SHIFTS, volunteerStats } from "@/lib/volunteer-stats";

import { respondToShift, takeOpenShift, updateMyTask } from "@/app/[lang]/dashboard/me/actions";

type Props = PageProps<"/[lang]/dashboard/my-shifts">;
type Dictionary = Awaited<ReturnType<typeof getDictionary>>;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).volunteers.myShiftsTitle };
}

const assignmentTone: Record<Schemas["ShiftAssignmentStatus"], BadgeTone> = {
  proposed: "warning",
  accepted: "success",
  declined: "danger",
  done: "success",
  no_show: "neutral",
};

/** Days left before the fair, in words once it is tomorrow, today or under way. */
function heroCountdown(start: string, end: string, today: string, t: Dictionary["volunteers"]): HeroCountdown | undefined {
  if (today > end) return undefined;
  if (today > start) return { kind: "words", text: t.heroLive };
  if (today === start) return { kind: "words", text: t.heroToday };
  const days = daysBetween(today, start).length - 1;
  return days === 1 ? { kind: "words", text: t.heroTomorrow } : { kind: "days", days, label: t.heroDays };
}

/** The volunteer's own page, made for a phone: when, where, whom to call, and a yes/no answer. */
async function MyShifts({ searchParams }: Props) {
  const [query, locale, dict] = await Promise.all([searchParams, getLocale(), getDictionary()]);
  const t = dict.volunteers;
  const { user, headers } = await requireUser(locale);
  const includePast = query.past === "1";
  // The whole history feeds the hours and badges; the list shows past shifts only on request.
  const [history, tasks, open, volunteering] = await Promise.all([
    expectData(await api.GET("/api/v1/me/shifts", { headers, params: { query: { include_past: true } } }), locale),
    expectData(await api.GET("/api/v1/me/tasks", { headers }), locale),
    expectData(await api.GET("/api/v1/me/open-shifts", { headers }), locale),
    expectData(await api.GET("/api/v1/me/volunteering", { headers }), locale),
  ]);
  const now = requestTime().getTime();
  const today = fairDay(requestTime().toISOString());
  const shifts = includePast ? history : history.filter((shift) => Date.parse(shift.ends_at) >= now);

  const weekday = new Intl.DateTimeFormat(intlLocales[locale], { weekday: "short", timeZone: FAIR_TIME_ZONE });
  const dayNumber = new Intl.DateTimeFormat(intlLocales[locale], { day: "numeric", timeZone: FAIR_TIME_ZONE });
  const dayName = new Intl.DateTimeFormat(intlLocales[locale], {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: FAIR_TIME_ZONE,
  });

  const openShifts: OpenShiftItem[] = open.map((shift) => {
    const zone = shift.zone_name ? localized(shift.zone_name, locale) : "";
    const skill = shift.required_skill_label ? localized(shift.required_skill_label, locale) : "";
    return {
      id: shift.shift_id,
      title: localized(shift.title, locale),
      when: `${formatDate(shift.starts_at, locale)}, ${timeRange(shift, locale, t)}`,
      place: [zone, shift.site_name].filter(Boolean).join(", "),
      fair: `${localized(shift.fair_name, locale)} (${shift.organization_name})`,
      places: shift.missing_count === 1 ? t.lastPlace : fill(t.placesLeft, { count: shift.missing_count }),
      lastPlace: shift.missing_count === 1,
      day: fairDay(shift.starts_at),
      dayLabel: dayName.format(new Date(shift.starts_at)),
      skill: skill
        ? {
            text: shift.has_required_skill ? t.hasSkill : fill(t.lacksSkill, { skill }),
            ok: Boolean(shift.has_required_skill),
          }
        : undefined,
    };
  });

  // The fair of the next shift, else the next fair of the volunteer's associations.
  const next = nextShift(history, now);
  const fairs = volunteering
    .flatMap((organization) => organization.fairs)
    .filter((fair) => fair.end_date >= today)
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  const fair = fairs.find((item) => item.fair_id === next?.fair_id) ?? fairs[0];
  const stats = volunteerStats(history, now);
  const firstName = user.full_name.trim().split(/\s+/)[0] || user.full_name;
  const place = (shift: Schemas["MyShiftRead"]) => {
    const zone = shift.zone_name ? localized(shift.zone_name, locale) : "";
    return [zone, shift.site_name, shift.site_address].filter(Boolean).join(", ");
  };
  const call = (shift: Schemas["MyShiftRead"]) =>
    shift.contact_name && shift.contact_phone
      ? { href: `tel:${shift.contact_phone}`, label: fill(t.call, { name: shift.contact_name, phone: shift.contact_phone }) }
      : undefined;
  const base = `/${locale}/dashboard/my-shifts`;
  const button = { pendingLabel: dict.common.sending, errors: dict.errors, errorTitle: dict.common.errorSummary };

  return (
    <>
      <BackLink href={`/${locale}/dashboard`}>{dict.dashboard.backToDashboard}</BackLink>
      <VolunteerHero
        photo={photos.vezzaniFete}
        creditLabel={dict.common.photoCredit}
        greeting={fill(t.greeting, { name: firstName })}
        fair={
          fair && {
            name: localized(fair.name, locale),
            dates: fill(dict.common.dateRange, {
              start: formatDate(fair.start_date, locale),
              end: formatDate(fair.end_date, locale),
            }),
          }
        }
        countdown={fair && heroCountdown(fair.start_date, fair.end_date, today, t)}
      >
        {next ? (
          <NextShiftCard
            heading={t.nextShiftTitle}
            title={localized(next.title, locale)}
            when={`${formatDate(next.starts_at, locale)}, ${timeRange(next, locale, t)}`}
            place={place(next) || undefined}
            call={call(next)}
            status={
              <StatusBadge tone={assignmentTone[next.status]}>
                {dict.enums.shiftAssignmentStatus[next.status]}
              </StatusBadge>
            }
          />
        ) : (
          openShifts.length > 0 && (
            <div className="rounded-2xl bg-bg-main p-5 shadow-lift">
              <h2 className="font-display text-2xl font-extrabold text-text-dark">{t.needYouTitle}</h2>
              <p className="mt-1 mb-4 text-lg">{fill(t.needYouText, { count: openShifts.length })}</p>
              <ButtonLink href="#open-shifts">
                <Icon name="heart" className="size-5" />
                {t.needYouButton}
              </ButtonLink>
            </div>
          )
        )}
      </VolunteerHero>

      <DashboardSection id="my-badges" title={t.badgesTitle}>
        <VolunteerBadges
          hours={formatNumber(stats.hours, locale)}
          hoursLabel={t.hoursGiven}
          earnedLabel={t.badgeEarned}
          lockedLabel={t.badgeLocked}
          badges={[
            {
              icon: "heart",
              title: t.badgeFirst,
              earned: stats.given > 0,
              detail: stats.given > 0 ? t.badgeFirstDone : t.badgeFirstTodo,
            },
            {
              icon: "clock",
              title: t.badgeEarly,
              earned: stats.early,
              detail: fill(stats.early ? t.badgeEarlyDone : t.badgeEarlyTodo, { hour: EARLY_HOUR }),
            },
            {
              icon: "star",
              title: t.badgeLoyal,
              earned: stats.fairs >= 2,
              detail: stats.fairs >= 2 ? fill(t.badgeLoyalDone, { count: stats.fairs }) : t.badgeLoyalTodo,
            },
            {
              icon: "trophy",
              title: t.badgePillar,
              earned: stats.given >= PILLAR_SHIFTS,
              detail:
                stats.given >= PILLAR_SHIFTS
                  ? fill(t.badgePillarDone, { count: stats.given })
                  : fill(t.badgePillarTodo, { count: PILLAR_SHIFTS - stats.given }),
            },
          ]}
        />
      </DashboardSection>

      <DashboardSection
        id="my-shifts"
        title={t.myShiftsTitle}
        intro={t.myShiftsIntro}
        action={
          <Link href={includePast ? base : `${base}?past=1`} className="inline-flex min-h-12 items-center text-lg underline">
            {includePast ? t.hidePast : t.showPast}
          </Link>
        }
      >
        {shifts.length === 0 ? (
          <EmptyState icon="calendar" message={t.noMyShifts} />
        ) : (
          <ul className="space-y-4">
            {shifts.map((shift) => {
              const answerable = shift.status === "proposed" || shift.status === "accepted" || shift.status === "declined";
              const past = Date.parse(shift.ends_at) < now;
              const date = new Date(shift.starts_at);
              return (
                <li key={shift.assignment_id}>
                  <MyShiftCard
                    weekday={weekday.format(date)}
                    dayNumber={dayNumber.format(date)}
                    title={localized(shift.title, locale)}
                    when={`${formatDate(shift.starts_at, locale)}, ${timeRange(shift, locale, t)}`}
                    place={place(shift) || undefined}
                    fair={`${localized(shift.fair_name, locale)} (${shift.organization_name})`}
                    past={past}
                    status={
                      <StatusBadge tone={assignmentTone[shift.status]}>
                        {dict.enums.shiftAssignmentStatus[shift.status]}
                      </StatusBadge>
                    }
                    call={past ? undefined : call(shift)}
                    contact={
                      shift.contact_name && !shift.contact_phone ? `${t.contactPerson} : ${shift.contact_name}` : undefined
                    }
                  >
                    {answerable && !past && shift.status !== "accepted" && (
                      <ActionButton
                        action={respondToShift.bind(null, shift.assignment_id, "accepted")}
                        label={t.accept}
                        doneMessage={t.acceptedMessage}
                        {...button}
                      />
                    )}
                    {answerable && !past && shift.status !== "declined" && (
                      <ActionButton
                        action={respondToShift.bind(null, shift.assignment_id, "declined")}
                        label={t.decline}
                        doneMessage={t.declinedMessage}
                        variant="secondary"
                        {...button}
                      />
                    )}
                  </MyShiftCard>
                </li>
              );
            })}
          </ul>
        )}
      </DashboardSection>

      <DashboardSection id="my-tasks" title={t.myTasksTitle}>
        {tasks.length === 0 ? (
          <EmptyState icon="checkSquare" message={t.noMyTasks} />
        ) : (
          <ul className="space-y-4">
            {tasks.map((task) => (
              <li key={task.id}>
                <DetailCard
                  title={task.title}
                  badge={
                    <span className="flex flex-wrap gap-2">
                      <StatusBadge tone={task.status === "done" ? "success" : "neutral"}>
                        {dict.enums.taskStatus[task.status]}
                      </StatusBadge>
                      {task.status !== "done" && task.due_date && task.due_date < today && (
                        <StatusBadge tone="danger">{t.overdue}</StatusBadge>
                      )}
                    </span>
                  }
                >
                  <p className="text-lg">{localized(task.fair_name, locale)}</p>
                  {task.due_date && (
                    <p className="text-lg">{fill(t.dueOn, { date: formatDate(task.due_date, locale) })}</p>
                  )}
                  {task.description && <p className="mt-2 whitespace-pre-line text-lg">{task.description}</p>}
                  {task.status !== "done" && (
                    <div className="mt-4 flex flex-wrap gap-3">
                      {task.status === "todo" && (
                        <ActionButton
                          action={updateMyTask.bind(null, task.id)}
                          label={t.markDoing}
                          doneMessage={t.taskUpdated}
                          fields={{ status: "doing" }}
                          variant="secondary"
                          {...button}
                        />
                      )}
                      <ActionButton
                        action={updateMyTask.bind(null, task.id)}
                        label={t.markDone}
                        doneMessage={t.taskUpdated}
                        fields={{ status: "done" }}
                        {...button}
                      />
                    </div>
                  )}
                </DetailCard>
              </li>
            ))}
          </ul>
        )}
      </DashboardSection>

      <DashboardSection id="open-shifts" title={t.openShiftsTitle} intro={t.openShiftsIntro}>
        <OpenShiftList
          shifts={openShifts}
          take={takeOpenShift}
          labels={{
            take: t.takeShift,
            takeNamed: t.takeShiftNamed,
            taken: t.shiftTaken,
            empty: t.noOpenShifts,
            sending: dict.common.sending,
            filter: t.filterDays,
            allDays: t.allDays,
          }}
          errors={dict.errors}
        />
      </DashboardSection>
    </>
  );
}

export default async function MyShiftsPage(props: Props) {
  const dict = await getDictionary();
  return (
    <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
      <MyShifts {...props} />
    </Suspense>
  );
}
