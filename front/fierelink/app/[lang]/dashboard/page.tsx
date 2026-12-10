import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { FairDates } from "@/components/fair-card";
import { PageTitle, SectionTitle } from "@/components/page-title";
import { Button, ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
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
      <PageTitle intro={fill(t.hello, { name: user.full_name })}>{t.title}</PageTitle>
      <form action={logout.bind(null, locale)} className="mb-10">
        <Button type="submit" variant="secondary">
          {t.logout}
        </Button>
      </form>
      {user.is_platform_admin && (
        <p className="mb-10">
          <ButtonLink href={`/${locale}/dashboard/admin`} variant="secondary">
            {dict.admin.open}
          </ButtonLink>
        </p>
      )}
      <section aria-labelledby="volunteering-title" className="mb-10">
        <SectionTitle id="volunteering-title">{dict.volunteers.homeTitle}</SectionTitle>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href={`/${locale}/dashboard/my-shifts`}>{dict.volunteers.myShiftsLink}</ButtonLink>
          <ButtonLink href={`/${locale}/dashboard/me`} variant="secondary">
            {dict.volunteers.myProfileLink}
          </ButtonLink>
        </div>
      </section>
      <section aria-labelledby="organizations-title">
        <SectionTitle id="organizations-title">{t.organizations}</SectionTitle>
        {organizations.length === 0 && <p className="text-lg">{t.noOrganization}</p>}
        <div className="space-y-8">
          {organizations.map(({ organization, fairs }) => (
            <section
              key={organization.id}
              aria-labelledby={`organization-${organization.id}`}
              className="rounded-xl border-2 border-secondary p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 id={`organization-${organization.id}`} className="text-xl font-bold text-text-dark">
                    {organization.name}
                  </h3>
                  <p className="text-lg">
                    {fill(dict.volunteers.roleLabel, { role: dict.enums.memberRole[organization.role] })}
                  </p>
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
                      {t.createFair}
                    </ButtonLink>
                  </div>
                )}
              </div>
              {organization.role !== "organizer" && (
                <p className="mt-4 text-lg">{dict.volunteers.volunteerNote}</p>
              )}
              {organization.role === "organizer" && (
                <h4 className="mt-4 text-lg font-semibold text-text-dark">{t.fairs}</h4>
              )}
              {organization.role === "organizer" && fairs.length === 0 && (
                <p className="text-lg">{t.noFairs}</p>
              )}
              {fairs.length > 0 && (
                <ul className="mt-2 space-y-3 text-lg">
                  {fairs.map((fair) => {
                    const name = localized(fair.name, locale);
                    return (
                      <li key={fair.id}>
                        <Link
                          href={`/${locale}/dashboard/fairs/${fair.id}`}
                          className="font-semibold text-primary underline"
                        >
                          {fill(t.openFair, { name })}
                        </Link>
                        <br />
                        <FairDates
                          start={fair.start_date}
                          end={fair.end_date}
                          locale={locale}
                          template={dict.common.dateRange}
                        />
                        {" · "}
                        {dict.enums.fairStatus[fair.status]}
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
