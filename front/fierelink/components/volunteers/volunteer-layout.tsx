import { type ReactNode, Suspense } from "react";

import { Container } from "@/components/ui/container";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";

import { VolunteerTabs } from "./volunteer-tabs";

async function Tabs() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const t = dict.volunteers;
  const base = `/${locale}/dashboard`;
  return (
    <VolunteerTabs
      label={t.spaceNav}
      tabs={[
        { href: `${base}/my-shifts`, label: t.tabMyShifts, icon: "calendar" },
        { href: `${base}/my-shifts#open-shifts`, label: t.tabOpenShifts, icon: "heart", anchor: true },
        { href: `${base}/me`, label: t.tabProfile, icon: "user" },
      ]}
    />
  );
}

/** Volunteer pages (my shifts, my profile) in the reading column, with their shared menu. */
export function VolunteerLayout({ children }: { children: ReactNode }) {
  return (
    <Container>
      <Suspense fallback={null}>
        <Tabs />
      </Suspense>
      {children}
    </Container>
  );
}
