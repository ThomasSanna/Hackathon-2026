import type { ReactNode } from "react";

const widths = {
  /** Forms and reading pages: lines stay short enough to read comfortably. */
  text: "max-w-4xl",
  /** Dashboards with a side menu, wide tables and grids. */
  wide: "max-w-7xl",
} as const;

/** Centred page column. The root layout leaves the full width free for photo banners. */
export function Container({ width = "text", children }: { width?: keyof typeof widths; children: ReactNode }) {
  return <div className={`mx-auto w-full ${widths[width]} px-4 py-8 sm:px-6`}>{children}</div>;
}

/** Layout of a route segment whose pages all sit in the reading column. */
export function TextColumnLayout({ children }: { children: ReactNode }) {
  return <Container>{children}</Container>;
}
