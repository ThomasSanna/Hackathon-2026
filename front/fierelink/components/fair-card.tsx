import Link from "next/link";

import { Bunting } from "@/components/ui/bunting";
import { Icon } from "@/components/ui/icon";
import type { Schemas } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { fill, formatDate, localized } from "@/lib/i18n/format";

export function FairDates({
  start,
  end,
  locale,
  template,
}: {
  start: string;
  end: string;
  locale: Locale;
  template: string;
}) {
  return <>{fill(template, { start: formatDate(start, locale), end: formatDate(end, locale) })}</>;
}

/**
 * Top of a fair card: its cover photo with the photographer's credit, or a festive violet panel
 * when the organizer has not chosen one (no stock photo stands in for a fair it does not show).
 */
export function FairCardCover({
  fair,
  creditLabel,
  className = "h-44",
}: {
  fair: Pick<Schemas["PublicFairSummary"], "slug" | "has_cover_image" | "cover_image_credit">;
  creditLabel: string;
  className?: string;
}) {
  return (
    <div className={`relative isolate overflow-hidden bg-linear-to-br from-primary to-night ${className}`}>
      {fair.has_cover_image ? (
        // Served by our own route: no optimisation needed, and the cover can change at any time.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/fairs/${fair.slug}/cover`}
          alt=""
          loading="lazy"
          className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <>
          <Bunting size="sm" palette="light" count={14} className="absolute inset-x-0 top-0" />
          <Icon name="flag" className="absolute right-5 bottom-4 size-14 text-secondary/70" />
        </>
      )}
      {fair.has_cover_image && fair.cover_image_credit && (
        <p className="absolute inset-x-0 bottom-0 bg-night/75 px-3 py-1 text-xs text-text-light">
          {creditLabel} {fair.cover_image_credit}
        </p>
      )}
    </div>
  );
}

export function FairCard({
  fair,
  locale,
  dict,
}: {
  fair: Schemas["PublicFairSummary"];
  locale: Locale;
  dict: Dictionary;
}) {
  const name = localized(fair.name, locale);
  return (
    <article className="lift group relative flex h-full flex-col overflow-hidden rounded-2xl border-2 border-line bg-bg-main shadow-card">
      <FairCardCover fair={fair} creditLabel={dict.common.photoCredit} />
      <div className="flex flex-1 flex-col gap-2 p-5 text-lg">
        <p>
          <span className="inline-flex rounded-full bg-primary-light px-3 py-1 text-base font-bold text-primary">
            {dict.enums.fairStatus[fair.status]}
          </span>
        </p>
        <h3 className="font-display text-2xl font-extrabold text-text-dark">
          {/* The whole card is clickable; the link itself keeps the fair's name. */}
          <Link
            href={`/${locale}/fairs/${fair.slug}`}
            className="underline decoration-secondary decoration-2 underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:text-primary"
          >
            {name}
          </Link>
        </h3>
        <p className="flex items-start gap-2">
          <Icon name="calendar" className="mt-0.5 size-5 shrink-0 text-primary" />
          <FairDates start={fair.start_date} end={fair.end_date} locale={locale} template={dict.common.dateRange} />
        </p>
        {fair.sites.length > 0 && (
          <p className="flex items-start gap-2">
            <Icon name="pin" className="mt-0.5 size-5 shrink-0 text-primary" />
            {fair.sites.map((site) => site.name).join(" · ")}
          </p>
        )}
        <p className="mt-auto pt-1 text-base text-text-body">
          {fill(dict.home.organizedBy, { name: fair.organization_name })}
          {fair.edition && ` · ${fill(dict.home.edition, { edition: fair.edition })}`}
        </p>
      </div>
    </article>
  );
}
