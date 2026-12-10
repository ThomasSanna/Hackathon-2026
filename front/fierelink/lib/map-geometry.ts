import type { Schemas } from "@/lib/api/types";

export type LatLngTuple = [number, number];
export type BoundsTuple = [LatLngTuple, LatLngTuple];

export type MapGeometry =
  | { type: "point"; lat: number; lng: number }
  | { type: "rect"; bounds: BoundsTuple };

/** Default center: Vezzani (Haute-Corse), reference fair site. */
export const DEFAULT_CORSICA_CENTER: LatLngTuple = [42.1736, 9.2464];

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Parse a backend JSONB map_geometry safely into a typed point or rectangle. */
export function parseGeometry(raw: Record<string, unknown> | null | undefined): MapGeometry | null {
  if (!raw || typeof raw !== "object") return null;
  if (raw.type === "point" && isFiniteNumber(raw.lat) && isFiniteNumber(raw.lng)) {
    return { type: "point", lat: raw.lat, lng: raw.lng };
  }
  if (raw.type === "rect" && Array.isArray(raw.bounds) && raw.bounds.length === 2) {
    const [a, b] = raw.bounds;
    if (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === 2 &&
      b.length === 2 &&
      isFiniteNumber(a[0]) &&
      isFiniteNumber(a[1]) &&
      isFiniteNumber(b[0]) &&
      isFiniteNumber(b[1])
    ) {
      return {
        type: "rect",
        bounds: [
          [Math.min(a[0], b[0]), Math.min(a[1], b[1])],
          [Math.max(a[0], b[0]), Math.max(a[1], b[1])],
        ],
      };
    }
  }
  return null;
}

export function geometryCenter(geometry: MapGeometry): LatLngTuple {
  if (geometry.type === "point") return [geometry.lat, geometry.lng];
  const [[s, w], [n, e]] = geometry.bounds;
  return [(s + n) / 2, (w + e) / 2];
}

export function formatCoord(value: number): string {
  return value.toFixed(6);
}

export function parseCoordString(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

/** High-contrast stroke/fill colors per zone type, compatible with WCAG contrast and palette. */
export const zoneColors: Record<Schemas["ZoneType"], { stroke: string; fill: string; short: string }> = {
  stands: { stroke: "#5A3378", fill: "#5A3378", short: "S" },
  kitchen: { stroke: "#9A3412", fill: "#C2410C", short: "C" },
  bar: { stroke: "#92400E", fill: "#B45309", short: "B" },
  stage: { stroke: "#6B21A8", fill: "#7E22CE", short: "SC" },
  kids: { stroke: "#0F766E", fill: "#0D9488", short: "E" },
  parking: { stroke: "#1D4ED8", fill: "#2563EB", short: "P" },
  first_aid: { stroke: "#A4161A", fill: "#DC2626", short: "+" },
  toilets: { stroke: "#334155", fill: "#475569", short: "WC" },
  reception: { stroke: "#1B5E20", fill: "#15803D", short: "i" },
  security: { stroke: "#111827", fill: "#1F2937", short: "SEC" },
};
