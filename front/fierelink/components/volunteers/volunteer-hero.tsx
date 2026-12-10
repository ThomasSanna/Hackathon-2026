import Image from "next/image";
import type { ReactNode } from "react";

import { Bunting } from "@/components/ui/bunting";
import { Icon } from "@/components/ui/icon";
import { PhotoCredit } from "@/components/ui/photo-credit";
import type { Photo } from "@/lib/photos";

export type HeroCountdown =
  /** Days left before the fair, shown big, with the words that follow the number. */
  | { kind: "days"; days: number; label: string }
  /** "Today", "Under way": words only. */
  | { kind: "words"; text: string };

/**
 * Festive top of the volunteer space (doc/maquette-ui-ux, Bénévole): a fair photo under a dark
 * veil, the greeting, how long until the fair and, in a white card, the next shift.
 */
export function VolunteerHero({
  photo,
  creditLabel,
  greeting,
  fair,
  countdown,
  children,
}: {
  photo: Photo;
  creditLabel: string;
  greeting: string;
  /** Name and dates of the next fair the volunteer takes part in. */
  fair?: { name: string; dates: string };
  countdown?: HeroCountdown;
  /** Next shift card, or an invitation to take one. */
  children?: ReactNode;
}) {
  return (
    <section aria-labelledby="volunteer-hero" className="relative isolate mb-10 overflow-hidden rounded-3xl bg-night shadow-card">
      <Image
        src={photo.src}
        alt=""
        fill
        priority
        sizes="(min-width: 56rem) 56rem, 100vw"
        className="-z-20 object-cover object-[center_30%]"
      />
      {/* A bright sky behind the greeting: the veil is doubled with a flat shade for contrast. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-night/45" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 photo-veil" />
      <Bunting size="sm" palette="light" count={18} className="absolute inset-x-0 top-0" />

      <div className="px-5 pt-14 pb-5 sm:px-8">
        <div className="animate-rise">
          {fair && (
            <p className="flex items-center gap-2 text-lg font-semibold text-secondary">
              <Icon name="flag" className="size-5" />
              {fair.name}
            </p>
          )}
          <h1 id="volunteer-hero" className="mt-1 font-display text-3xl font-extrabold text-text-light sm:text-4xl">
            {greeting}
          </h1>
        </div>

        {countdown && (
          <div className="mt-5 flex flex-wrap items-end gap-x-4 gap-y-1 text-text-light">
            {countdown.kind === "days" ? (
              <p className="flex items-end gap-3">
                <span className="animate-pop font-display text-6xl leading-none font-extrabold text-secondary">
                  {countdown.days}
                </span>
                <span className="pb-1 text-xl font-bold">{countdown.label}</span>
              </p>
            ) : (
              <p className="text-2xl font-bold text-secondary">{countdown.text}</p>
            )}
            {fair && <p className="w-full text-lg">{fair.dates}</p>}
          </div>
        )}

        {children && <div className="mt-6 animate-rise [animation-delay:120ms]">{children}</div>}

        <PhotoCredit photo={photo} label={creditLabel} className="mt-5" />
      </div>
    </section>
  );
}

/** White card on the hero: the next shift with when, where, and whom to call. */
export function NextShiftCard({
  heading,
  title,
  when,
  place,
  call,
  status,
}: {
  heading: string;
  title: string;
  when: string;
  place?: string;
  call?: { href: string; label: string };
  status?: ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-bg-main p-5 text-text-dark shadow-lift">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold tracking-wider text-primary uppercase">{heading}</h2>
        {status}
      </div>
      <p className="mt-2 font-display text-2xl font-extrabold">{title}</p>
      <p className="mt-2 flex items-start gap-2 text-lg font-semibold">
        <Icon name="clock" className="mt-0.5 size-5 shrink-0 text-primary" />
        {when}
      </p>
      {place && (
        <p className="mt-1 flex items-start gap-2 text-lg">
          <Icon name="pin" className="mt-0.5 size-5 shrink-0 text-primary" />
          {place}
        </p>
      )}
      {call && (
        <a
          href={call.href}
          className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-primary px-4 py-2 text-lg font-bold text-primary hover:bg-primary-light"
        >
          <Icon name="phone" className="size-5" />
          {call.label}
        </a>
      )}
    </div>
  );
}
