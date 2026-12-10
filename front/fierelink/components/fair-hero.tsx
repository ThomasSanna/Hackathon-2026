import Image from "next/image";
import type { ReactNode } from "react";

import { Bunting } from "@/components/ui/bunting";
import { Icon, type IconName } from "@/components/ui/icon";

/**
 * Top of a fair's public page (doc/maquette-ui-ux, Foire): its cover photo under a dark veil,
 * bunting, how soon it opens, its name and pitch, then the main actions. Without a cover, a
 * violet panel: no stock photo stands in for a fair it does not show.
 */
export function FairHero({
  slug,
  hasCover,
  credit,
  creditLabel,
  soon,
  name,
  pitch,
  children,
}: {
  slug: string;
  hasCover: boolean;
  credit: string | null;
  creditLabel: string;
  soon?: string;
  name: string;
  pitch?: string;
  /** Action buttons. */
  children?: ReactNode;
}) {
  return (
    <section
      aria-labelledby="fair-title"
      className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-primary to-night shadow-card"
    >
      {hasCover && (
        <Image
          src={`/api/fairs/${slug}/cover`}
          alt=""
          fill
          unoptimized
          priority
          sizes="(min-width: 80rem) 80rem, 100vw"
          className="-z-20 object-cover object-[center_35%]"
        />
      )}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-night/30" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 photo-veil" />
      <Bunting size="lg" palette="light" count={30} className="absolute inset-x-0 top-0" />

      <div className="flex min-h-[26rem] flex-col justify-end px-5 pt-20 pb-6 sm:px-10 sm:pb-8">
        <div className="max-w-3xl animate-rise">
          {soon && (
            <p className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-full bg-secondary px-4 text-lg font-bold text-text-dark">
              <Icon name="clock" className="size-5" />
              {soon}
            </p>
          )}
          <h1 id="fair-title" className="font-display text-4xl font-extrabold text-text-light drop-shadow sm:text-5xl">
            {name}
          </h1>
          {pitch && <p className="mt-3 text-xl text-text-light">{pitch}</p>}
        </div>
        {children && (
          <div className="mt-6 flex animate-rise flex-col gap-3 [animation-delay:120ms] sm:flex-row sm:flex-wrap">
            {children}
          </div>
        )}
        {hasCover && credit && (
          <p className="mt-5 text-sm text-text-light/90">
            {creditLabel} {credit}
          </p>
        )}
      </div>
    </section>
  );
}

/** One key fact under the hero, as an item of a list: dates, places, entry, organizer. */
export function FairFact({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 rounded-2xl border-2 border-line bg-bg-main p-4 shadow-card">
      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary-light text-text-dark">
        <Icon name={icon} />
      </span>
      <div className="min-w-0 text-lg">
        <p className="text-base font-bold tracking-wide text-primary uppercase">{label}</p>
        <p className="font-semibold break-words text-text-dark">{children}</p>
      </div>
    </li>
  );
}
