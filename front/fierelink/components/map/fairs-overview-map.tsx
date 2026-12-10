"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { FairDates } from "@/components/fair-card";
import { type MapFairMarker, OsmCanvas } from "@/components/map/osm-canvas";
import { ButtonLink } from "@/components/ui/button";
import type { Schemas } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { fill, localized } from "@/lib/i18n/format";
import { type LatLngTuple, parseCoordString } from "@/lib/map-geometry";

/** Center of Corsica so every island fair is visible on landing. */
const CORSICA_OVERVIEW: LatLngTuple = [42.15, 9.08];

function fairPosition(fair: Schemas["PublicFairSummary"]): LatLngTuple | null {
  for (const site of fair.sites) {
    const lat = parseCoordString(site.latitude);
    const lng = parseCoordString(site.longitude);
    if (lat !== null && lng !== null) return [lat, lng];
  }
  return null;
}

/**
 * Interactive Corsica-wide map for the home page: visitors see every published fair
 * at once; clicking or zooming in on a fair selects it and lets them jump to its plan.
 */
export function FairsOverviewMap({
  fairs,
  locale,
  dict,
}: {
  fairs: Schemas["PublicFairSummary"][];
  locale: Locale;
  dict: Dictionary;
}) {
  const router = useRouter();
  const [selectedSlug, setSelectedSlug] = useState<string | null>(fairs[0]?.slug ?? null);
  const [focusCenter, setFocusCenter] = useState<LatLngTuple | null>(null);

  const markers: MapFairMarker[] = fairs
    .map<MapFairMarker | null>((fair) => {
      const pos = fairPosition(fair);
      if (!pos) return null;
      return {
        slug: fair.slug,
        label: localized(fair.name, locale),
        position: pos,
        isCurrent: fair.slug === selectedSlug,
      };
    })
    .filter((item): item is MapFairMarker => item !== null);

  if (markers.length === 0) return null;

  const selectedFair = fairs.find((f) => f.slug === selectedSlug) ?? fairs[0];

  function handleSelect(slug: string, navigate = false) {
    setSelectedSlug(slug);
    const fair = fairs.find((f) => f.slug === slug);
    const pos = fair ? fairPosition(fair) : null;
    if (pos) setFocusCenter(pos);
    if (navigate) router.push(`/${locale}/fairs/${slug}`);
  }

  return (
    <div className="space-y-4">
      <p className="text-lg text-text-body">{dict.home.mapIntro}</p>
      <div className="grid gap-6 lg:grid-cols-12">
        <aside
          aria-label={dict.home.fairsTitle}
          className="space-y-3 rounded-xl border-2 border-secondary bg-bg-main p-4 lg:col-span-5 lg:max-h-[28rem] lg:overflow-y-auto"
        >
          <ul className="space-y-3">
            {fairs.map((fair) => {
              const name = localized(fair.name, locale);
              const active = fair.slug === selectedSlug;
              return (
                <li key={fair.slug}>
                  <button
                    type="button"
                    onClick={() => handleSelect(fair.slug)}
                    className={`w-full rounded-lg border-2 p-3 text-left transition-colors ${
                      active
                        ? "border-primary bg-secondary-light/70"
                        : "border-secondary hover:bg-secondary-light/40"
                    }`}
                  >
                    <p className="text-lg font-bold text-text-dark">{name}</p>
                    <p className="text-base text-text-body">
                      <FairDates
                        start={fair.start_date}
                        end={fair.end_date}
                        locale={locale}
                        template={dict.common.dateRange}
                      />
                    </p>
                    <p className="text-sm text-text-body">
                      {fair.sites.map((s) => s.name).join(" · ")}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <div className="space-y-4 lg:col-span-7">
          <OsmCanvas
            ariaLabel={dict.home.mapTitle}
            center={focusCenter ?? CORSICA_OVERVIEW}
            zoom={focusCenter ? 11 : 9}
            heightClass="h-[24rem] lg:h-[28rem]"
            fairs={markers}
            enableZoomLod
            zoomHintLabels={{
              fairs: dict.fair.mapZoomFairs,
              sites: dict.fair.mapZoomSites,
              zones: dict.fair.mapZoomZones,
              stands: dict.fair.mapZoomStands,
            }}
            onSelectFair={(slug) => handleSelect(slug, slug === selectedSlug)}
            onZoomIntoFair={(slug, z) => {
              setSelectedSlug(slug);
              if (z >= 13) router.push(`/${locale}/fairs/${slug}`);
            }}
          />

          {selectedFair && (
            <div
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-primary bg-secondary-light/50 p-4"
            >
              <div>
                <h3 className="text-xl font-bold text-text-dark">
                  {localized(selectedFair.name, locale)}
                </h3>
                <p className="text-base text-text-body">
                  {fill(dict.home.organizedBy, { name: selectedFair.organization_name })}
                </p>
              </div>
              <ButtonLink href={`/${locale}/fairs/${selectedFair.slug}`}>
                {fill(dict.home.seeFair, { name: localized(selectedFair.name, locale) })}
              </ButtonLink>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
