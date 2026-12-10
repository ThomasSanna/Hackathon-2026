import type { Metadata } from "next";

import { PageTitle, SectionTitle } from "@/components/page-title";
import { getDictionary } from "@/lib/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).privacy.title };
}

export default async function PrivacyPage() {
  const { privacy } = await getDictionary();
  const sections = [
    ["collected", privacy.collectedTitle, privacy.collected],
    ["survey", privacy.surveyTitle, privacy.survey],
    ["payment", privacy.paymentTitle, privacy.payment],
    ["retention", privacy.retentionTitle, privacy.retention],
    ["cookies", privacy.cookiesTitle, privacy.cookies],
    ["rights", privacy.rightsTitle, privacy.rights],
  ] as const;
  return (
    <>
      <PageTitle intro={privacy.intro}>{privacy.title}</PageTitle>
      <div className="space-y-8">
        {sections.map(([id, title, body]) => (
          <section key={id} aria-labelledby={id}>
            <SectionTitle id={id}>{title}</SectionTitle>
            <p className="text-lg">{body}</p>
          </section>
        ))}
      </div>
    </>
  );
}
