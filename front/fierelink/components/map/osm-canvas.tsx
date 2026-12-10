"use client";

import "leaflet/dist/leaflet.css";

import type L from "leaflet";
import { useEffect, useRef, useState } from "react";

import type { Schemas } from "@/lib/api/types";
import {
  type BoundsTuple,
  DEFAULT_CORSICA_CENTER,
  type LatLngTuple,
  type MapGeometry,
  geometryCenter,
  zoneColors,
} from "@/lib/map-geometry";

export type MapZoneOverlay = {
  id: string;
  label: string;
  type: Schemas["ZoneType"];
  geometry: MapGeometry;
};

export type MapStandOverlay = {
  id: string;
  number: string;
  label: string;
  geometry: MapGeometry;
  hasElectricity: boolean;
  tone?: "free" | "occupied" | "suggested" | "partner";
};

export type MapSiteMarker = {
  id: string;
  label: string;
  position: LatLngTuple;
};

export type InteractionMode = "inspect" | "pick-point" | "draw-rect";

const standToneColors: Record<NonNullable<MapStandOverlay["tone"]>, { bg: string; fg: string; border: string }> = {
  free: { bg: "#FFFFFF", fg: "#5A3378", border: "#5A3378" },
  occupied: { bg: "#5A3378", fg: "#FFFFFF", border: "#000000" },
  suggested: { bg: "#D5B57B", fg: "#000000", border: "#5A3378" },
  partner: { bg: "#1B5E20", fg: "#FFFFFF", border: "#000000" },
};

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Interactive OpenStreetMap canvas built on Leaflet.
 * Always pair with an accessible keyboard-navigable list or form inputs.
 */
export function OsmCanvas({
  ariaLabel,
  center = DEFAULT_CORSICA_CENTER,
  zoom = 16,
  heightClass = "h-[26rem]",
  sites = [],
  zones = [],
  stands = [],
  selectedId,
  mode = "inspect",
  draftPoint = null,
  draftRect = null,
  onSelectZone,
  onSelectStand,
  onPickPoint,
  onDrawRect,
}: {
  ariaLabel: string;
  center?: LatLngTuple;
  zoom?: number;
  heightClass?: string;
  sites?: MapSiteMarker[];
  zones?: MapZoneOverlay[];
  stands?: MapStandOverlay[];
  selectedId?: string | null;
  mode?: InteractionMode;
  draftPoint?: LatLngTuple | null;
  draftRect?: BoundsTuple | null;
  onSelectZone?: (id: string) => void;
  onSelectStand?: (id: string) => void;
  onPickPoint?: (point: LatLngTuple) => void;
  onDrawRect?: (bounds: BoundsTuple) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const leafletRef = useRef<typeof L | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const firstCornerRef = useRef<LatLngTuple | null>(null);
  const [firstCorner, setFirstCorner] = useState<LatLngTuple | null>(null);
  const [ready, setReady] = useState(false);

  const callbacksRef = useRef({ onSelectZone, onSelectStand, onPickPoint, onDrawRect, mode });
  useEffect(() => {
    callbacksRef.current = { onSelectZone, onSelectStand, onPickPoint, onDrawRect, mode };
    if (mode !== "draw-rect") {
      firstCornerRef.current = null;
    }
  }, [onSelectZone, onSelectStand, onPickPoint, onDrawRect, mode]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const leaflet = (await import("leaflet")).default;
      if (!active || !containerRef.current) return;
      leafletRef.current = leaflet;

      const map = leaflet.map(containerRef.current, {
        center,
        zoom,
        scrollWheelZoom: true,
      });

      leaflet
        .tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 20,
          attribution: "&copy; OpenStreetMap contributors",
        })
        .addTo(map);

      const group = leaflet.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;

      map.on("click", (event: L.LeafletMouseEvent) => {
        const point: LatLngTuple = [
          Number(event.latlng.lat.toFixed(6)),
          Number(event.latlng.lng.toFixed(6)),
        ];
        const current = callbacksRef.current;
        if (current.mode === "pick-point") {
          current.onPickPoint?.(point);
        } else if (current.mode === "draw-rect") {
          if (!firstCornerRef.current) {
            firstCornerRef.current = point;
            setFirstCorner(point);
          } else {
            const a = firstCornerRef.current;
            const bounds: BoundsTuple = [
              [Math.min(a[0], point[0]), Math.min(a[1], point[1])],
              [Math.max(a[0], point[0]), Math.max(a[1], point[1])],
            ];
            firstCornerRef.current = null;
            setFirstCorner(null);
            current.onDrawRect?.(bounds);
          }
        }
      });

      setReady(true);
    }
    void init();
    return () => {
      active = false;
      mapRef.current?.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // Center/zoom updates are handled by the dedicated effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-center when switching sites.
  const centerLat = center[0];
  const centerLng = center[1];
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    mapRef.current.setView([centerLat, centerLng], zoom);
  }, [ready, centerLat, centerLng, zoom]);

  // Render overlays (sites, zones, stands, and draft shapes).
  useEffect(() => {
    const leaflet = leafletRef.current;
    const group = layerGroupRef.current;
    if (!ready || !leaflet || !group) return;

    group.clearLayers();

    for (const site of sites) {
      const icon = leaflet.divIcon({
        className: "",
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        html: `<div style="width:28px;height:28px;border-radius:9999px;background:#5A3378;color:#FFFFFF;border:3px solid #D5B57B;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;box-shadow:0 2px 4px rgba(0,0,0,.35);">★</div>`,
      });
      leaflet.marker(site.position, { icon }).bindTooltip(escapeHtml(site.label), { direction: "top" }).addTo(group);
    }

    for (const zone of zones) {
      const style = zoneColors[zone.type];
      const isSelected = selectedId === zone.id;
      const layer =
        zone.geometry.type === "rect"
          ? leaflet.rectangle(zone.geometry.bounds, {
              color: isSelected ? "#000000" : style.stroke,
              fillColor: style.fill,
              fillOpacity: isSelected ? 0.35 : 0.2,
              weight: isSelected ? 4 : 2,
            })
          : leaflet.circle([zone.geometry.lat, zone.geometry.lng], {
              radius: 14,
              color: isSelected ? "#000000" : style.stroke,
              fillColor: style.fill,
              fillOpacity: isSelected ? 0.35 : 0.22,
              weight: isSelected ? 4 : 2,
            });
      layer.bindTooltip(escapeHtml(zone.label), { sticky: true });
      layer.on("click", (ev) => {
        if (callbacksRef.current.mode === "inspect") {
          leaflet.DomEvent.stopPropagation(ev);
          callbacksRef.current.onSelectZone?.(zone.id);
        }
      });
      layer.addTo(group);

      // Center badge with zone short code so colors are never the only visual cue.
      const badgeCenter = geometryCenter(zone.geometry);
      const badgeIcon = leaflet.divIcon({
        className: "",
        iconSize: [34, 24],
        iconAnchor: [17, 12],
        html: `<div style="padding:1px 6px;border-radius:6px;background:${style.stroke};color:#FFFFFF;border:2px solid #FFFFFF;font-size:11px;font-weight:700;text-align:center;white-space:nowrap;">${escapeHtml(style.short)}</div>`,
      });
      const badge = leaflet.marker(badgeCenter, { icon: badgeIcon, interactive: callbacksRef.current.mode === "inspect" });
      badge.on("click", (ev) => {
        if (callbacksRef.current.mode === "inspect") {
          leaflet.DomEvent.stopPropagation(ev);
          callbacksRef.current.onSelectZone?.(zone.id);
        }
      });
      badge.addTo(group);
    }

    for (const stand of stands) {
      const pos = geometryCenter(stand.geometry);
      const tone = standToneColors[stand.tone ?? "free"];
      const isSelected = selectedId === stand.id;
      const elec = stand.hasElectricity ? " ⚡" : "";
      const icon = leaflet.divIcon({
        className: "",
        iconSize: [48, 30],
        iconAnchor: [24, 15],
        html: `<div style="min-width:44px;height:28px;padding:0 6px;border-radius:8px;background:${tone.bg};color:${tone.fg};border:${isSelected ? "3px solid #000000" : `2px solid ${tone.border}`};display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;box-shadow:0 2px 4px rgba(0,0,0,.3);white-space:nowrap;">${escapeHtml(stand.number)}${elec}</div>`,
      });
      const marker = leaflet.marker(pos, { icon });
      marker.bindTooltip(escapeHtml(stand.label), { direction: "top" });
      marker.on("click", (ev) => {
        if (callbacksRef.current.mode === "inspect") {
          leaflet.DomEvent.stopPropagation(ev);
          callbacksRef.current.onSelectStand?.(stand.id);
        }
      });
      marker.addTo(group);
    }

    if (draftPoint) {
      leaflet
        .circleMarker(draftPoint, {
          radius: 10,
          color: "#000000",
          fillColor: "#D5B57B",
          fillOpacity: 0.9,
          weight: 3,
        })
        .addTo(group);
    }

    if (firstCorner && mode === "draw-rect") {
      leaflet
        .circleMarker(firstCorner, {
          radius: 8,
          color: "#5A3378",
          fillColor: "#D5B57B",
          fillOpacity: 0.95,
          weight: 3,
        })
        .addTo(group);
    }

    if (draftRect) {
      leaflet
        .rectangle(draftRect, {
          color: "#5A3378",
          fillColor: "#D5B57B",
          fillOpacity: 0.35,
          weight: 3,
          dashArray: "6 6",
        })
        .addTo(group);
    }
  }, [ready, sites, zones, stands, selectedId, draftPoint, draftRect, firstCorner, mode]);

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      className={`relative w-full overflow-hidden rounded-xl border-2 border-text-dark ${heightClass} ${
        mode === "inspect" ? "" : "cursor-crosshair"
      }`}
    >
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
