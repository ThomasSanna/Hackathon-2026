"use client";

import { useState } from "react";

import { StatusBadge } from "@/components/dashboard/shell";
import {
  type MapStandOverlay,
  type MapZoneOverlay,
  OsmCanvas,
} from "@/components/map/osm-canvas";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/fields";
import type { Schemas } from "@/lib/api/types";
import { activityCategories } from "@/lib/enums";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { fill, localized } from "@/lib/i18n/format";
import {
  DEFAULT_CORSICA_CENTER,
  type LatLngTuple,
  geometryCenter,
  parseCoordString,
  parseGeometry,
} from "@/lib/map-geometry";

type PublicFilter = "all" | "exhibitors" | "partners" | "services";

/**
 * Accessible OpenStreetMap fair map for visitors: shows stands, confirmed exhibitors,
 * partners displayed on the map, and site services, always paired with a keyboard list.
 */
export function PublicFairMap({
  sites,
  zones,
  partners,
  locale,
  dict,
}: {
  sites: Schemas["PublicSite"][];
  zones: Schemas["PublicZone"][];
  partners: Schemas["PublicPartner"][];
  locale: Locale;
  dict: Dictionary;
}) {
  const t = dict.fair;
  const mapPartners = partners.filter((p) => p.shown_on_map);

  const [activeSiteId, setActiveSiteId] = useState(sites[0]?.id ?? "");
  const [filter, setFilter] = useState<PublicFilter>("all");
  const [activityFilter, setActivityFilter] = useState<string>("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusCenter, setFocusCenter] = useState<LatLngTuple | null>(null);

  const activeSite = sites.find((s) => s.id === activeSiteId) ?? sites[0];
  const siteZones = activeSite ? zones.filter((z) => z.site_id === activeSite.id) : zones;

  const partnersByZone = new Map<string, Schemas["PublicPartner"][]>();
  const partnersByStand = new Map<string, Schemas["PublicPartner"][]>();
  for (const partner of mapPartners) {
    if (partner.zone_id) {
      const list = partnersByZone.get(partner.zone_id) ?? [];
      list.push(partner);
      partnersByZone.set(partner.zone_id, list);
    }
    if (partner.stand_id) {
      const list = partnersByStand.get(partner.stand_id) ?? [];
      list.push(partner);
      partnersByStand.set(partner.stand_id, list);
    }
  }

  const serviceZones = siteZones.filter((z) => z.type !== "stands");
  const allStands = siteZones.flatMap((zone) =>
    zone.stands.map((stand) => ({
      stand,
      zone,
      partners: partnersByStand.get(stand.id) ?? [],
    })),
  );

  const filteredStands = allStands.filter(({ stand, partners: standPartners }) => {
    if (filter === "services") return false;
    if (filter === "partners") return standPartners.length > 0;
    if (filter === "exhibitors") {
      if (!stand.exhibitor_name) return false;
      if (activityFilter && stand.exhibitor_activity !== activityFilter) return false;
      return true;
    }
    if (activityFilter && stand.exhibitor_activity !== activityFilter) return false;
    return true;
  });

  const filteredZones = siteZones.filter((zone) => {
    if (filter === "services") return zone.type !== "stands";
    if (filter === "partners") {
      return (partnersByZone.get(zone.id)?.length ?? 0) > 0 || zone.stands.some((s) => partnersByStand.has(s.id));
    }
    if (filter === "exhibitors") return zone.type === "stands";
    return true;
  });

  const siteLat = parseCoordString(activeSite?.latitude);
  const siteLng = parseCoordString(activeSite?.longitude);
  const defaultCenter: LatLngTuple =
    siteLat !== null && siteLng !== null ? [siteLat, siteLng] : DEFAULT_CORSICA_CENTER;

  const zoneOverlays: MapZoneOverlay[] = filteredZones
    .map((zone) => {
      const geometry = parseGeometry(zone.map_geometry);
      if (!geometry) return null;
      return {
        id: zone.id,
        label: `${localized(zone.name, locale)} (${dict.enums.zoneType[zone.type]})`,
        type: zone.type,
        geometry,
      };
    })
    .filter((item): item is MapZoneOverlay => item !== null);

  const standOverlays: MapStandOverlay[] = filteredStands
    .map<MapStandOverlay | null>(({ stand, partners: standPartners }) => {
      const geometry = parseGeometry(stand.map_geometry);
      if (!geometry) return null;
      const tone: MapStandOverlay["tone"] =
        standPartners.length > 0 ? "partner" : stand.exhibitor_name ? "occupied" : "free";
      const label = stand.exhibitor_name
        ? `Stand ${stand.number} · ${stand.exhibitor_name}`
        : `Stand ${stand.number} · ${t.mapStandFree}`;
      return {
        id: stand.id,
        number: stand.number,
        label,
        geometry,
        hasElectricity: stand.has_electricity,
        tone,
      };
    })
    .filter((item): item is MapStandOverlay => item !== null);

  const selectedStand = allStands.find((item) => item.stand.id === selectedId);
  const selectedZone = siteZones.find((z) => z.id === selectedId);

  function focusItem(id: string, rawGeometry: Record<string, unknown> | null | undefined) {
    setSelectedId(id);
    const parsed = parseGeometry(rawGeometry);
    if (parsed) setFocusCenter(geometryCenter(parsed));
  }

  return (
    <div className="space-y-6">
      <p className="text-lg text-text-body">{t.mapIntro}</p>

      {sites.length > 1 && (
        <div role="group" aria-label={t.places} className="flex flex-wrap gap-3">
          {sites.map((site) => (
            <Button
              key={site.id}
              type="button"
              variant={site.id === activeSite?.id ? "primary" : "secondary"}
              onClick={() => {
                setActiveSiteId(site.id);
                setSelectedId(null);
                setFocusCenter(null);
              }}
            >
              {site.name}
            </Button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-end gap-4">
        <div role="group" aria-label={t.mapTitle} className="flex flex-wrap gap-3">
          {(
            [
              ["all", t.mapFilterAll],
              ["exhibitors", t.mapFilterExhibitors],
              ["services", t.mapFilterServices],
              ...(mapPartners.length > 0 ? ([["partners", t.mapFilterPartners]] as const) : []),
            ] as const
          ).map(([key, label]) => (
            <Button
              key={key}
              type="button"
              variant={filter === key ? "primary" : "secondary"}
              onClick={() => setFilter(key)}
            >
              {label}
            </Button>
          ))}
        </div>

        {(filter === "all" || filter === "exhibitors") && (
          <div className="min-w-60">
            <SelectField
              name="public_activity_filter"
              id="public-activity-filter"
              label={t.mapFilterActivity}
              optionalLabel={dict.common.optional}
              value={activityFilter}
              onChange={(event) => setActivityFilter(event.target.value)}
              options={[
                { value: "", label: t.mapAllActivities },
                ...activityCategories.map((cat) => ({
                  value: cat,
                  label: dict.enums.activity[cat],
                })),
              ]}
            />
          </div>
        )}
      </div>

      <OsmCanvas
        ariaLabel={t.mapTitle}
        center={focusCenter ?? defaultCenter}
        zoom={17}
        heightClass="h-[26rem]"
        sites={
          siteLat !== null && siteLng !== null && activeSite
            ? [{ id: activeSite.id, label: activeSite.name, position: [siteLat, siteLng] }]
            : []
        }
        zones={zoneOverlays}
        stands={standOverlays}
        selectedId={selectedId}
        onSelectZone={(id) => setSelectedId(id)}
        onSelectStand={(id) => setSelectedId(id)}
      />

      <div aria-live="polite" className="min-h-4">
        {selectedStand && (
          <div className="rounded-xl border-2 border-primary bg-secondary-light/50 p-5">
            <p className="text-sm font-semibold uppercase text-primary">{t.mapSelected}</p>
            <h3 className="mt-1 text-xl font-bold text-text-dark">
              Stand {selectedStand.stand.number} ·{" "}
              {selectedStand.stand.exhibitor_name ?? t.mapStandFree}
            </h3>
            <p className="mt-1 text-lg text-text-body">
              {localized(selectedStand.zone.name, locale)} ·{" "}
              {fill(t.mapMeters, { meters: selectedStand.stand.length_m })}
              {selectedStand.stand.exhibitor_activity &&
                ` · ${dict.enums.activity[selectedStand.stand.exhibitor_activity]}`}
            </p>
            {selectedStand.partners.length > 0 && (
              <p className="mt-2 text-base font-semibold text-success">
                {t.mapPartnersOnMap} :{" "}
                {selectedStand.partners.map((p) => p.company_name).join(", ")}
              </p>
            )}
          </div>
        )}

        {selectedZone && (
          <div className="rounded-xl border-2 border-primary bg-secondary-light/50 p-5">
            <p className="text-sm font-semibold uppercase text-primary">{t.mapSelected}</p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <h3 className="text-xl font-bold text-text-dark">
                {localized(selectedZone.name, locale)}
              </h3>
              <StatusBadge tone="primary">{dict.enums.zoneType[selectedZone.type]}</StatusBadge>
            </div>
            {(selectedZone.parking_spots !== null || selectedZone.capacity !== null) && (
              <p className="mt-2 text-lg text-text-body">
                {selectedZone.parking_spots !== null &&
                  fill(t.mapParkingSpots, { count: selectedZone.parking_spots })}
                {selectedZone.parking_spots !== null && selectedZone.capacity !== null && " · "}
                {selectedZone.capacity !== null &&
                  fill(t.mapCapacity, { count: selectedZone.capacity })}
              </p>
            )}
            {(partnersByZone.get(selectedZone.id)?.length ?? 0) > 0 && (
              <p className="mt-2 text-base font-semibold text-success">
                {t.mapPartnersOnMap} :{" "}
                {partnersByZone
                  .get(selectedZone.id)!
                  .map((p) => p.company_name)
                  .join(", ")}
              </p>
            )}
          </div>
        )}
      </div>

      {filteredStands.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xl font-bold text-text-dark">
            {t.mapStandsList} ({filteredStands.length})
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {filteredStands.map(({ stand, zone, partners: standPartners }) => (
              <li
                key={stand.id}
                className="flex items-start justify-between gap-3 rounded-xl border-2 border-secondary p-4"
              >
                <div className="space-y-1">
                  <p className="text-lg font-bold text-text-dark">
                    Stand {stand.number} · {stand.exhibitor_name ?? t.mapStandFree}
                  </p>
                  <p className="text-base text-text-body">
                    {localized(zone.name, locale)}
                    {stand.exhibitor_activity &&
                      ` · ${dict.enums.activity[stand.exhibitor_activity]}`}
                  </p>
                  {standPartners.length > 0 && (
                    <p className="text-base font-semibold text-primary">
                      {standPartners.map((p) => p.company_name).join(", ")}
                    </p>
                  )}
                </div>
                {stand.map_geometry && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => focusItem(stand.id, stand.map_geometry)}
                  >
                    {t.mapShowOnMap}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {serviceZones.length > 0 && filter !== "exhibitors" && (
        <div className="space-y-3">
          <h3 className="text-xl font-bold text-text-dark">{t.mapServicesList}</h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {serviceZones.map((zone) => (
              <li
                key={zone.id}
                className="flex items-start justify-between gap-3 rounded-xl border-2 border-secondary p-4"
              >
                <div className="space-y-1">
                  <p className="text-lg font-bold text-text-dark">{localized(zone.name, locale)}</p>
                  <p className="text-base text-text-body">
                    {dict.enums.zoneType[zone.type]}
                    {zone.parking_spots !== null &&
                      ` · ${fill(t.mapParkingSpots, { count: zone.parking_spots })}`}
                    {zone.capacity !== null && ` · ${fill(t.mapCapacity, { count: zone.capacity })}`}
                  </p>
                </div>
                {zone.map_geometry && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => focusItem(zone.id, zone.map_geometry)}
                  >
                    {t.mapShowOnMap}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
