import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BackLink } from "@/components/back-link";
import { FairForm } from "@/components/dashboard/fair-form";
import { EmptyState } from "@/components/dashboard/shell";
import { PageTitle } from "@/components/page-title";
import { fairStatuses } from "@/lib/enums";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { requireUser } from "@/lib/session";

import { createFair } from "../actions";

type Props = PageProps<"/[lang]/dashboard/fairs/new">;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).dashboard.createFairTitle };
}

async function NewFairContent({ searchParams }: Props) {
  const [query, locale, dict] = await Promise.all([searchParams, getLocale(), getDictionary()]);
  const t = dict.dashboard;
  const { user } = await requireUser(locale);
  const organizations = user.organizations
    .filter((org) => org.role === "organizer")
    .map((org) => ({ value: org.id, label: org.name }));
  // Volunteers create no fair: the page does not exist for them.
  if (organizations.length === 0 && user.organizations.length > 0) notFound();
  const defaultOrganizationId = typeof query.organization === "string" ? query.organization : undefined;

  return (
    <>
      <BackLink href={`/${locale}/dashboard`}>{t.backToDashboard}</BackLink>
      <PageTitle intro={t.createFairIntro}>{t.createFairTitle}</PageTitle>
      {organizations.length === 0 ? (
        <EmptyState message={t.noOrganization} />
      ) : (
        <FairForm
          action={createFair.bind(null, locale)}
          organizations={organizations}
          defaultOrganizationId={defaultOrganizationId}
          statuses={fairStatuses.map((value) => ({
            value,
            label: dict.enums.fairStatus[value],
          }))}
          t={t}
          common={dict.common}
          errors={dict.errors}
          submitLabel={t.createFair}
        />
      )}
    </>
  );
}

export default async function NewFairPage(props: Props) {
  const dict = await getDictionary();
  return (
    <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
      <NewFairContent {...props} />
    </Suspense>
  );
}
