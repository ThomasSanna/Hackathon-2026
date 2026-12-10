import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState, StatusBadge } from "@/components/dashboard/shell";
import { FairDates } from "@/components/fair-card";
import { PageTitle, SectionTitle } from "@/components/page-title";
import { Bunting } from "@/components/ui/bunting";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { api } from "@/lib/api/client";
import { allPages } from "@/lib/api/pages";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { fill, localized } from "@/lib/i18n/format";
import { expectData, requireUser } from "@/lib/session";

import { logout } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).dashboard.title };
}

async function Overview() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.dashboard;
  const { user, headers } = await requireUser(locale);
  const visibleOrganizations = user.is_platform_admin
    ? expectData(await api.GET("/api/v1/organizations", { headers }), locale).map((org) => ({
        id: org.id,
        name: org.name,
        slug: org.slug,
        role: "organizer" as const,
      }))
    : user.organizations;
  const organizations = await Promise.all(
    visibleOrganizations.map(async (organization) => ({
      organization,
      // Volunteers manage no fair: the API refuses them the list.
      fairs:
        organization.role === "organizer"
          ? await allPages(async (limit, offset) =>
              expectData(
                await api.GET("/api/v1/organizations/{parent_id}/fairs", {
                  headers,
                  params: { path: { parent_id: organization.id }, query: { limit, offset } },
                }),
                locale,
              ),
            )
          : [],
    })),
  );

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageTitle intro={fill(t.hello, { name: user.full_name })}>{t.title}</PageTitle>
        <form action={logout.bind(null, locale)} className="mb-6">
          <Button type="submit" variant="secondary">
            {t.logout}
          </Button>
        </form>
      </div>
      {user.is_platform_admin && (
        <p className="mb-8">
          <ButtonLink href={`/${locale}/dashboard/admin`} variant="secondary">
            <Icon name="lock" className="size-5" />
            {dict.admin.open}
          </ButtonLink>
        </p>
      )}
      <section
        aria-labelledby="volunteering-title"
        className="relative isolate mb-10 overflow-hidden rounded-3xl bg-primary px-5 pt-12 pb-6 text-text-light shadow-card sm:px-8"
      >
        <Bunting size="sm" palette="light" count={18} className="absolute inset-x-0 top-0" />
        <h2 id="volunteering-title" className="flex items-center gap-3 font-display text-2xl font-extrabold">
          <Icon name="heart" className="size-7 text-secondary" />
          {dict.volunteers.homeTitle}
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <ButtonLink href={`/${locale}/dashboard/my-shifts`} variant="accent">
            <Icon name="calendar" className="size-5" />
            {dict.volunteers.myShiftsLink}
          </ButtonLink>
          <Link
            href={`/${locale}/dashboard/me`}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-text-light px-5 py-3 text-lg font-bold text-text-light hover:bg-text-light/10"
          >
            <Icon name="user" className="size-5" />
            {dict.volunteers.myProfileLink}
          </Link>
        </div>
      </section>
      <section aria-labelledby="organizations-title">
        <SectionTitle id="organizations-title">{t.organizations}</SectionTitle>
        {organizations.length === 0 && <EmptyState icon="users" message={t.noOrganization} />}
        <div className="space-y-6">
          {organizations.map(({ organization, fairs }) => (
            <section
              key={organization.id}
              aria-labelledby={`organization-${organization.id}`}
              className="rounded-2xl border-2 border-line bg-bg-main p-5 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary-light text-text-dark"
                  >
                    <Icon name={organization.role === "organizer" ? "flag" : "heart"} />
                  </span>
                  <div>
                    <h3 id={`organization-${organization.id}`} className="font-display text-xl font-extrabold text-text-dark">
                      {organization.name}
                    </h3>
                    <p className="text-lg">
                      {fill(dict.volunteers.roleLabel, { role: dict.enums.memberRole[organization.role] })}
                    </p>
                  </div>
                </div>
                {organization.role === "organizer" && (
                  <div className="flex flex-wrap gap-3">
                    <ButtonLink href={`/${locale}/dashboard/organizations/${organization.id}`} variant="secondary">
                      {fill(dict.organization.manage, { name: organization.name })}
                    </ButtonLink>
                    <ButtonLink
                      href={`/${locale}/dashboard/organizations/${organization.id}/members`}
                      variant="secondary"
                    >
                      {fill(dict.volunteers.membersLink, { name: organization.name })}
                    </ButtonLink>
                    <ButtonLink href={`/${locale}/dashboard/fairs/new?organization=${organization.id}`}>
                      <Icon name="plus" className="size-5" />
                      {t.createFair}
                    </ButtonLink>
                  </div>
                )}
              </div>
              {organization.role !== "organizer" && (
                <p className="mt-4 text-lg">{dict.volunteers.volunteerNote}</p>
              )}
              {organization.role === "organizer" && (
                <h4 className="mt-5 text-lg font-bold text-text-dark">{t.fairs}</h4>
              )}
              {organization.role === "organizer" && fairs.length === 0 && (
                <p className="text-lg">{t.noFairs}</p>
              )}
              {fairs.length > 0 && (
                <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                  {fairs.map((fair) => {
                    const name = localized(fair.name, locale);
                    return (
                      <li key={fair.id}>
                        <Link
                          href={`/${locale}/dashboard/fairs/${fair.id}`}
                          className="lift group flex h-full flex-col gap-2 rounded-2xl border-2 border-line bg-cream p-4 hover:border-primary"
                        >
                          <span className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-display text-lg font-extrabold text-primary group-hover:underline">
                              {name}
                            </span>
                            <StatusBadge tone={fair.status === "live" ? "success" : "primary"}>
                              {dict.enums.fairStatus[fair.status]}
                            </StatusBadge>
                          </span>
                          <span className="flex items-start gap-2 text-base text-text-body">
                            <Icon name="calendar" className="mt-0.5 size-5 shrink-0 text-primary" />
                            <FairDates
                              start={fair.start_date}
                              end={fair.end_date}
                              locale={locale}
                              template={dict.common.dateRange}
                            />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ))}
        </div>
      </section>
    </>
  );
}

export default async function DashboardPage() {
  const dict = await getDictionary();
  return (
    <Container>
      <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
        <Overview />
      </Suspense>
    </Container>
  );
}
