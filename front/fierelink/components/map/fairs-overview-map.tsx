"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { FairCard, FairCardCover } from "@/components/fair-card";
import { type MapFairMarker, OsmCanvas } from "@/components/map/osm-canvas";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import type { Schemas } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { fill, formatShortDate, localized } from "@/lib/i18n/format";
import { type LatLngTuple, parseCoordString } from "@/lib/map-geometry";
import { useMediaQuery } from "@/lib/use-media-query";

type Fair = Schemas["PublicFairSummary"];

/** Center of Corsica so every island fair is visible on landing. */
const CORSICA_OVERVIEW: LatLngTuple = [42.15, 9.08];

function fairPosition(fair: Fair): LatLngTuple | null {
  for (const site of fair.sites) {
    const lat = parseCoordString(site.latitude);
    const lng = parseCoordString(site.longitude);
    if (lat !== null && lng !== null) return [lat, lng];
  }
  return null;
}

/** Lower case, without accents: "Vézzani" is found by typing "vezzani". */
function searchable(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function matches(fair: Fair, query: string, locale: Locale): boolean {
  if (!query) return true;
  const haystack = [
    localized(fair.name, locale),
    fair.organization_name,
    ...fair.sites.flatMap((site) => [site.name, site.address ?? ""]),
  ].join(" ");
  return searchable(haystack).includes(searchable(query));
}

/** The chosen fair, in a card: under the map on phones (a sheet), beside it on large screens. */
function SelectedFair({
  fair,
  locale,
  dict,
  onClose,
}: {
  fair: Fair;
  locale: Locale;
  dict: Dictionary;
  onClose?: () => void;
}) {
  const name = localized(fair.name, locale);
  return (
    <div className="overflow-hidden rounded-2xl border-2 border-line bg-bg-main shadow-lift">
      <div className="relative">
        <FairCardCover
          fair={fair}
          creditLabel={dict.common.photoCredit}
          className="h-20 lg:h-52"
        />
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.home.closeCard}
            className="absolute top-2 right-2 grid size-12 place-items-center rounded-full bg-bg-main text-text-dark shadow-card hover:bg-primary-light"
          >
            <Icon name="x" />
          </button>
        )}
      </div>
      <div className="space-y-1.5 p-4 text-lg lg:space-y-2 lg:p-5">
        <h2 className="font-display text-xl font-extrabold text-text-dark lg:text-2xl">
          {name}
        </h2>
        <p className="flex items-start gap-2">
          <Icon
            name="calendar"
            className="mt-0.5 size-5 shrink-0 text-primary"
          />
          {fill(dict.common.dateRange, {
            start: formatShortDate(fair.start_date, locale),
            end: formatShortDate(fair.end_date, locale),
          })}
        </p>
        {fair.sites.length > 0 && (
          <p className="flex items-start gap-2">
            <Icon name="pin" className="mt-0.5 size-5 shrink-0 text-primary" />
            {fair.sites.map((site) => site.name).join(" · ")}
          </p>
        )}
        {localized(fair.description, locale) && (
          <p className="hidden text-base text-text-body lg:block">
            {localized(fair.description, locale)}
          </p>
        )}
        <p className="hidden text-base text-text-body lg:block">
          {fill(dict.home.organizedBy, { name: fair.organization_name })}
        </p>
        <div className="pt-2">
          <ButtonLink href={`/${locale}/fairs/${fair.slug}`}>
            {fill(dict.home.seeFair, { name })}
            <Icon name="arrowRight" className="size-5" />
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

/**
 * Home page explorer (doc/maquette-ui-ux, AccueilMobile): a search, the map of Corsica first,
 * then every fair as a card. A fair picked on the map opens in a sheet over the bottom of the
 * map on phones, and in a panel beside it on large screens. The cards are the keyboard and
 * screen reader route to every fair; the map repeats them for the eye.
 */
export function FairsOverviewMap({
  fairs,
  locale,
  dict,
}: {
  fairs: Fair[];
  locale: Locale;
  dict: Dictionary;
}) {
  const router = useRouter();
  const searchId = useId();
  const wide = useMediaQuery("(min-width: 64rem)");
  const [query, setQuery] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [focusCenter, setFocusCenter] = useState<LatLngTuple | null>(null);

  const visible = fairs.filter((fair) => matches(fair, query.trim(), locale));
  const markers: MapFairMarker[] = visible.flatMap((fair) => {
    const position = fairPosition(fair);
    return position
      ? [
          {
            slug: fair.slug,
            label: localized(fair.name, locale),
            position,
            isCurrent: fair.slug === selectedSlug,
          },
        ]
      : [];
  });
  const picked = visible.find((fair) => fair.slug === selectedSlug);
  // Large screens always show a fair beside the map; phones only once one is picked.
  const shown =
    picked ??
    (wide
      ? (visible.find((fair) => fairPosition(fair)) ?? visible[0])
      : undefined);

  function select(slug: string, navigate = false) {
    setSelectedSlug(slug);
    const fair = fairs.find((item) => item.slug === slug);
    const position = fair ? fairPosition(fair) : null;
    if (position) setFocusCenter(position);
    if (navigate) router.push(`/${locale}/fairs/${slug}`);
  }

  return (
    <div className="space-y-5">
      <div role="search" className="max-w-xl">
        <label
          htmlFor={searchId}
          className="mb-1 block text-lg font-bold text-text-dark"
        >
          {dict.home.searchLabel}
        </label>
        <div className="relative">
          <Icon
            name="search"
            className="pointer-events-none absolute top-1/2 left-4 size-6 -translate-y-1/2 text-primary"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelectedSlug(null);
            }}
            placeholder={dict.home.searchPlaceholder}
            className="min-h-14 w-full rounded-2xl border-2 border-text-dark bg-bg-main py-3 pr-4 pl-12 text-lg"
          />
        </div>
      </div>
      <p aria-live="polite" className="text-lg font-bold text-primary">
        {visible.length === 0
          ? fill(dict.home.noMatch, { query: query.trim() })
          : fill(dict.home.fairsCount, { count: visible.length })}
      </p>

      {markers.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="relative">
              <OsmCanvas
                ariaLabel={dict.home.mapTitle}
                center={focusCenter ?? CORSICA_OVERVIEW}
                // A little further out on phones, so the whole island fits the narrow screen.
                zoom={focusCenter ? 11 : wide ? 9 : 8}
                heightClass="h-[62vh] min-h-80 lg:h-[32rem]"
                fairs={markers}
                enableZoomLod
                zoomHintLabels={{
                  fairs: dict.fair.mapZoomFairs,
                  sites: dict.fair.mapZoomSites,
                  zones: dict.fair.mapZoomZones,
                  stands: dict.fair.mapZoomStands,
                }}
                onSelectFair={(slug) => select(slug, slug === selectedSlug)}
                onZoomIntoFair={(slug, zoom) => {
                  setSelectedSlug(slug);
                  if (zoom >= 13) router.push(`/${locale}/fairs/${slug}`);
                }}
              />
              {shown && !wide && (
                <div
                  aria-live="polite"
                  className="absolute inset-x-2 bottom-2 z-[1100] animate-sheet"
                >
                  <SelectedFair
                    fair={shown}
                    locale={locale}
                    dict={dict}
                    onClose={() => setSelectedSlug(null)}
                  />
                </div>
              )}
            </div>
            <p className="mt-2 text-base text-text-body">
              {dict.home.mapIntro}
            </p>
          </div>
          {shown && wide && (
            <div aria-live="polite" className="lg:col-span-5">
              <SelectedFair
                key={shown.slug}
                fair={shown}
                locale={locale}
                dict={dict}
              />
            </div>
          )}
        </div>
      )}

      {visible.length > 0 && (
        <section aria-labelledby="fair-cards-title" className="pt-4">
          <h2
            id="fair-cards-title"
            className="mb-4 font-display text-2xl font-extrabold text-text-dark"
          >
            {dict.home.fairsTitle}
          </h2>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((fair, index) => (
              <li
                key={fair.slug}
                className="animate-rise"
                style={{
                  animationDelay: `${Math.min(index, 6) * 60}ms`,
                  animationFillMode: "backwards",
                }}
              >
                <FairCard fair={fair} locale={locale} dict={dict} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
