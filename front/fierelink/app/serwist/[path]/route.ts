import { spawnSync } from "node:child_process";
import { createSerwistRoute } from "@serwist/turbopack";

import { defaultLocale } from "@/lib/i18n/config";

const revision =
  spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" }).stdout?.trim() ||
  crypto.randomUUID();

export const {
  dynamic,
  dynamicParams,
  revalidate,
  generateStaticParams,
  GET,
} = createSerwistRoute({
  // "/" only redirects to a language: precache the default language home page instead.
  additionalPrecacheEntries: [{ url: `/${defaultLocale}`, revision }],
  swSrc: "app/sw.ts",
  useNativeEsbuild: true,
});
