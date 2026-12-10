import Link from "next/link";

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
    <article className="rounded-xl border-2 border-secondary p-5">
      <h3 className="text-2xl font-bold text-text-dark">
        <Link href={`/${locale}/fairs/${fair.slug}`} className="underline">
          {name}
        </Link>
      </h3>
      <p className="mt-2 text-lg">
        <FairDates
          start={fair.start_date}
          end={fair.end_date}
          locale={locale}
          template={dict.common.dateRange}
        />
      </p>
      {fair.sites.length > 0 && (
        <p className="text-lg">{fair.sites.map((site) => site.name).join(" · ")}</p>
      )}
      <p className="mt-2">
        {fill(dict.home.organizedBy, { name: fair.organization_name })}
        {fair.edition && ` · ${fill(dict.home.edition, { edition: fair.edition })}`}
      </p>
      <p className="mt-2 font-semibold text-primary">{dict.enums.fairStatus[fair.status]}</p>
    </article>
  );
}
