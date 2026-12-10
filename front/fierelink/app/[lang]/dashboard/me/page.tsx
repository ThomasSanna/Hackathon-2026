import type { Metadata } from "next";
import { Suspense } from "react";

import { BackLink } from "@/components/back-link";
import { DashboardSection, EmptyState } from "@/components/dashboard/shell";
import { PageTitle } from "@/components/page-title";
import { AvailabilityForm } from "@/components/volunteers/availability-form";
import { MemberSkillsForm } from "@/components/volunteers/member-skills-form";
import { api } from "@/lib/api/client";
import { allPages } from "@/lib/api/pages";
import { fairDay, requestTime } from "@/lib/fair-time";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { fill, localized } from "@/lib/i18n/format";
import { expectData, requireUser } from "@/lib/session";

import { saveAvailabilities, saveMemberSkills } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).volunteers.profileTitle };
}

async function Profile() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.volunteers;
  const { user, headers } = await requireUser(locale);
  const today = fairDay(requestTime().toISOString());

  const organizations = await Promise.all(
    user.organizations.map(async (organization) => {
      const [skills, mine, fairs] = await Promise.all([
        allPages(async (limit, offset) =>
          expectData(
            await api.GET("/api/v1/organizations/{parent_id}/skills", {
              headers,
              params: { path: { parent_id: organization.id }, query: { limit, offset } },
            }),
            locale,
          ),
        ),
        expectData(
          await api.GET("/api/v1/organizations/{organization_id}/members/{user_id}/skills", {
            headers,
            params: { path: { organization_id: organization.id, user_id: user.id } },
          }),
          locale,
        ),
        allPages(async (limit, offset) =>
          expectData(
            await api.GET("/api/v1/organizations/{parent_id}/fairs", {
              headers,
              params: { path: { parent_id: organization.id }, query: { limit, offset } },
            }),
            locale,
          ),
        ),
      ]);
      const upcoming = fairs
        .filter((fair) => fair.end_date >= today && fair.status !== "archived")
        .sort((a, b) => a.start_date.localeCompare(b.start_date));
      const availabilities = await Promise.all(
        upcoming.map(async (fair) => ({
          fair,
          slots: expectData(
            await api.GET("/api/v1/fairs/{fair_id}/members/{user_id}/availabilities", {
              headers,
              params: { path: { fair_id: fair.id, user_id: user.id } },
            }),
            locale,
          ),
        })),
      );
      return { organization, skills, mine, availabilities };
    }),
  );

  return (
    <>
      <BackLink href={`/${locale}/dashboard`}>{dict.dashboard.backToDashboard}</BackLink>
      <PageTitle intro={t.profileIntro}>{t.profileTitle}</PageTitle>
      {organizations.length === 0 && <EmptyState message={dict.dashboard.noOrganization} />}
      {organizations.map(({ organization, skills, mine, availabilities }) => (
        <div key={organization.id}>
          <DashboardSection
            id={`skills-${organization.id}`}
            title={fill(t.skillsTitle, { organization: organization.name })}
          >
            <MemberSkillsForm
              id={`skills-${organization.id}`}
              skills={skills}
              current={mine}
              action={saveMemberSkills.bind(null, organization.id, user.id)}
              locale={locale}
              doneMessage={t.skillsSaved}
              t={t}
              common={dict.common}
              errors={dict.errors}
            />
          </DashboardSection>
          {availabilities.length === 0 ? (
            <DashboardSection id={`fairs-${organization.id}`} title={organization.name}>
              <EmptyState message={t.noUpcomingFairs} />
            </DashboardSection>
          ) : (
            availabilities.map(({ fair, slots }) => (
              <DashboardSection
                key={fair.id}
                id={`availability-${fair.id}`}
                title={fill(t.availabilityTitle, { fair: localized(fair.name, locale) })}
              >
                <AvailabilityForm
                  id={`availability-${fair.id}`}
                  fair={fair}
                  slots={slots}
                  action={saveAvailabilities.bind(null, fair.id, user.id)}
                  locale={locale}
                  doneMessage={t.availabilitySaved}
                  t={t}
                  common={dict.common}
                  errors={dict.errors}
                />
              </DashboardSection>
            ))
          )}
        </div>
      ))}
    </>
  );
}

export default async function ProfilePage() {
  const dict = await getDictionary();
  return (
    <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
      <Profile />
    </Suspense>
  );
}
