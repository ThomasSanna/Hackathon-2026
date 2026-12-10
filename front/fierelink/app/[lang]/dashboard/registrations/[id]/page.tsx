import type { Metadata } from "next";
import { Suspense } from "react";

import { BackLink } from "@/components/back-link";
import { FollowUpForm } from "@/components/dashboard/follow-up-form";
import { Facts } from "@/components/facts";
import { PageTitle, SectionTitle } from "@/components/page-title";
import { api } from "@/lib/api/client";
import { allPages } from "@/lib/api/pages";
import { registrationStatuses } from "@/lib/enums";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { fill, formatMoney, formatNumber, formatShortDate, localized } from "@/lib/i18n/format";
import { expectData, requireUser } from "@/lib/session";

import { updateFollowUp } from "../../actions";

type Props = PageProps<"/[lang]/dashboard/registrations/[id]">;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).dashboard.manageTitle };
}

async function RegistrationFile({ params }: Props) {
  const [{ id }, locale, dict] = await Promise.all([params, getLocale(), getDictionary()]);
  const t = dict.dashboard;
  const form = dict.registrationForm;
  const { headers } = await requireUser(locale);
  const registration = expectData(
    await api.GET("/api/v1/registrations/{item_id}", { headers, params: { path: { item_id: id } } }),
    locale,
  );
  const [exhibitorResult, fairResult, documents] = await Promise.all([
    api.GET("/api/v1/exhibitors/{exhibitor_id}", {
      headers,
      params: { path: { exhibitor_id: registration.exhibitor_id } },
    }),
    api.GET("/api/v1/fairs/{item_id}", { headers, params: { path: { item_id: registration.fair_id } } }),
    allPages(async (limit, offset) =>
      expectData(
        await api.GET("/api/v1/registrations/{parent_id}/registration-documents", {
          headers,
          params: { path: { parent_id: id }, query: { limit, offset } },
        }),
        locale,
      ),
    ),
  ]);
  const exhibitor = expectData(exhibitorResult, locale);
  const fair = expectData(fairResult, locale);
  const documentTypes = await allPages(async (limit, offset) =>
    expectData(
      await api.GET("/api/v1/organizations/{parent_id}/document-types", {
        headers,
        params: { path: { parent_id: fair.organization_id }, query: { limit, offset } },
      }),
      locale,
    ),
  );
  const typeLabels = new Map(documentTypes.map((type) => [type.id, localized(type.label, locale)]));
  const yesNo = (value: boolean) => (value ? dict.common.yes : dict.common.no);
  const legalId = exhibitor.legal_id
    ? `${exhibitor.legal_id}${exhibitor.legal_id_valid ? "" : ` (${t.legalIdInvalid})`}`
    : "";
  const address = [exhibitor.address, [exhibitor.postal_code, exhibitor.city].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      <BackLink href={`/${locale}/dashboard/fairs/${registration.fair_id}`}>
        {`${t.backToFair} · ${localized(fair.name, locale)}`}
      </BackLink>
      <PageTitle intro={dict.enums.registrationStatus[registration.status]}>
        {fill(t.registrationTitle, { name: exhibitor.company_name })}
      </PageTitle>

      <section aria-labelledby="contact-title">
        <SectionTitle id="contact-title">{t.contact}</SectionTitle>
        <Facts
          items={[
            [form.contactName, exhibitor.contact_name ?? ""],
            [
              form.email,
              exhibitor.email && (
                <a href={`mailto:${exhibitor.email}`} className="text-primary underline">
                  {exhibitor.email}
                </a>
              ),
            ],
            [
              form.phone,
              exhibitor.phone && (
                <a href={`tel:${exhibitor.phone}`} className="text-primary underline">
                  {exhibitor.phone}
                </a>
              ),
            ],
            [form.address, address],
            [form.legalId, legalId],
            [form.activityCategory, dict.enums.activity[exhibitor.activity_category]],
          ]}
        />
      </section>

      <section aria-labelledby="request-title" className="mt-12">
        <SectionTitle id="request-title">{t.request}</SectionTitle>
        <Facts
          items={[
            [t.products, registration.products ?? ""],
            [t.meters, formatNumber(registration.linear_meters, locale)],
            [t.gazebo, yesNo(registration.needs_gazebo)],
            [
              t.electricity,
              registration.needs_electricity && registration.electricity_voltage
                ? `${dict.common.yes} · ${registration.electricity_voltage} V`
                : yesNo(registration.needs_electricity),
            ],
            [
              t.demonstration,
              registration.does_demonstration
                ? (registration.demonstration_description ?? dict.common.yes)
                : dict.common.no,
            ],
            [t.fee, registration.fee_amount ? formatMoney(registration.fee_amount, locale) : ""],
          ]}
        />
      </section>

      <section aria-labelledby="documents-title" className="mt-12">
        <SectionTitle id="documents-title">{t.documents}</SectionTitle>
        {documents.length === 0 ? (
          <p className="text-lg">{t.noDocuments}</p>
        ) : (
          <ul className="space-y-3 text-lg">
            {documents.map((document) => {
              const label = typeLabels.get(document.document_type_id) ?? "";
              return (
                <li key={document.id} className="rounded-xl border-2 border-secondary p-4">
                  <a href={`/api/registration-documents/${document.id}`} className="font-semibold text-primary underline">
                    {fill(t.download, { name: label })}
                  </a>
                  <p>
                    {fill(dict.access.documentReceived, { date: formatShortDate(document.uploaded_at, locale) })}
                    {document.validated_at && ` · ${dict.access.documentValidated}`}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="manage-title" className="mt-12">
        <SectionTitle id="manage-title">{t.manageTitle}</SectionTitle>
        <FollowUpForm
          action={updateFollowUp.bind(null, registration.id)}
          status={registration.status}
          notes={registration.notes ?? ""}
          statuses={registrationStatuses.map((value) => ({
            value,
            label: dict.enums.registrationStatus[value],
          }))}
          t={t}
          common={dict.common}
          errors={dict.errors}
        />
      </section>
    </>
  );
}

export default async function RegistrationFilePage(props: Props) {
  const dict = await getDictionary();
  return (
    <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
      <RegistrationFile {...props} />
    </Suspense>
  );
}
