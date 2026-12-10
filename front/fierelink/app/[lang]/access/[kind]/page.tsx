import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AccessGate } from "@/components/access/access-gate";
import { Button } from "@/components/ui/button";
import { type AccessKind, accessToken, isAccessKind } from "@/lib/access-links";
import type { Locale } from "@/lib/i18n/config";
import { type Dictionary, getDictionary, getLocale } from "@/lib/i18n/dictionaries";

import { forgetAccessLink, rememberAccessLink } from "./actions";
import { BookingView } from "./booking-view";
import { NoLink } from "./no-link";
import { RegistrationView } from "./registration-view";
import { SponsorshipView } from "./sponsorship-view";

type Props = PageProps<"/[lang]/access/[kind]">;

const views = {
  registration: RegistrationView,
  sponsorship: SponsorshipView,
  booking: BookingView,
} satisfies Record<AccessKind, unknown>;

const titles = {
  registration: "registrationTitle",
  sponsorship: "sponsorshipTitle",
  booking: "bookingTitle",
} as const satisfies Record<AccessKind, keyof Dictionary["access"]>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ kind }, dict] = await Promise.all([params, getDictionary()]);
  return { title: isAccessKind(kind) ? dict.access[titles[kind]] : dict.access.noLinkTitle };
}

async function PersonalFile({ kind, locale, dict }: { kind: AccessKind; locale: Locale; dict: Dictionary }) {
  const token = await accessToken(kind);
  if (!token) return <NoLink kind={kind} locale={locale} dict={dict} />;
  const View = views[kind];
  return (
    <>
      <View token={token} locale={locale} dict={dict} />
      <section className="mt-16 border-t-2 border-secondary pt-6">
        <form action={forgetAccessLink.bind(null, kind)}>
          <Button type="submit" variant="secondary" aria-describedby="forget-hint">
            {dict.access.forget}
          </Button>
        </form>
        <p id="forget-hint" className="mt-2 text-base">
          {dict.access.forgetHint}
        </p>
      </section>
    </>
  );
}

async function Content({ params }: Props) {
  const [{ kind }, locale, dict] = await Promise.all([params, getLocale(), getDictionary()]);
  if (!isAccessKind(kind)) notFound();
  return (
    <AccessGate
      remember={rememberAccessLink.bind(null, kind)}
      loading={dict.common.loading}
      opening={dict.access.opening}
    >
      <PersonalFile kind={kind} locale={locale} dict={dict} />
    </AccessGate>
  );
}

export default async function AccessPage(props: Props) {
  const dict = await getDictionary();
  return (
    <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
      <Content {...props} />
    </Suspense>
  );
}
