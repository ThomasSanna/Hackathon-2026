import type { Metadata } from "next";
import { Suspense } from "react";

import { DashboardSection, StatCard, StatGrid, StatusBadge } from "@/components/dashboard/shell";
import { ButtonLink } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { allPages } from "@/lib/api/pages";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { formatMoney } from "@/lib/i18n/format";
import { expectData, requireUser } from "@/lib/session";

type Props = PageProps<"/[lang]/dashboard/fairs/[id]">;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).dashboard.overviewTitle };
}

async function FairOverview({ params }: Props) {
  const [{ id }, locale, dict] = await Promise.all([params, getLocale(), getDictionary()]);
  const t = dict.dashboard;
  const { headers } = await requireUser(locale);
  const [sites, registrations, pricingResult] = await Promise.all([
    allPages(async (limit, offset) =>
      expectData(
        await api.GET("/api/v1/fairs/{parent_id}/sites", {
          headers,
          params: { path: { parent_id: id }, query: { limit, offset } },
        }),
        locale,
      ),
    ),
    allPages(async (limit, offset) =>
      expectData(
        await api.GET("/api/v1/fairs/{parent_id}/registrations", {
          headers,
          params: { path: { parent_id: id }, query: { limit, offset } },
        }),
        locale,
      ),
    ),
    api.GET("/api/v1/fairs/{fair_id}/pricing", { headers, params: { path: { fair_id: id } } }),
  ]);

  const zonesBySite = await Promise.all(
    sites.map((site) =>
      allPages(async (limit, offset) =>
        expectData(
          await api.GET("/api/v1/sites/{parent_id}/zones", {
            headers,
            params: { path: { parent_id: site.id }, query: { limit, offset } },
          }),
          locale,
        ),
      ),
    ),
  );
  const zones = zonesBySite.flat();
  const standsByZone = await Promise.all(
    zones.map((zone) =>
      allPages(async (limit, offset) =>
        expectData(
          await api.GET("/api/v1/zones/{parent_id}/stands", {
            headers,
            params: { path: { parent_id: zone.id }, query: { limit, offset } },
          }),
          locale,
        ),
      ),
    ),
  );
  const standsCount = standsByZone.reduce((sum, list) => sum + list.length, 0);

  const toReview = registrations.filter((r) => r.status === "submitted").length;
  const toCallBack = registrations.filter((r) => r.status === "to_call_back").length;
  const confirmed = registrations.filter((r) => r.status === "confirmed").length;
  const pricing = pricingResult.response.ok ? pricingResult.data : undefined;
  const base = `/${locale}/dashboard/fairs/${id}`;

  return (
    <>
      <DashboardSection
        id="overview-stats"
        title={t.overviewTitle}
        action={
          <StatusBadge tone={pricing ? "success" : "warning"}>
            {pricing
              ? `${t.pricingConfigured} (${formatMoney(pricing.base_fee, locale)})`
              : t.pricingMissing}
          </StatusBadge>
        }
      >
        <StatGrid>
          <StatCard label={t.statSites} value={sites.length} />
          <StatCard label={t.statZones} value={zones.length} />
          <StatCard label={t.statStands} value={standsCount} />
          <StatCard label={t.statRegistrations} value={registrations.length} tone="accent" />
          <StatCard label={t.statToReview} value={toReview} tone={toReview > 0 ? "warning" : "neutral"} />
          <StatCard label={t.statToCallBack} value={toCallBack} tone={toCallBack > 0 ? "warning" : "neutral"} />
          <StatCard label={t.statConfirmed} value={confirmed} />
        </StatGrid>
      </DashboardSection>

      <DashboardSection id="overview-actions" title={t.quickActions}>
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap">
          <ButtonLink href={`${base}/settings`}>{t.navSettings}</ButtonLink>
          <ButtonLink href={`${base}/map`} variant="secondary">
            {t.navMap}
          </ButtonLink>
          <ButtonLink href={`${base}/exhibitors`} variant="secondary">
            {t.navExhibitors}
          </ButtonLink>
          {toCallBack > 0 && (
            <ButtonLink href={`${base}/exhibitors?filter=to_call_back`} variant="secondary">
              {`${t.filterCallBack} (${toCallBack})`}
            </ButtonLink>
          )}
        </div>
      </DashboardSection>
    </>
  );
}

export default async function FairOverviewPage(props: Props) {
  const dict = await getDictionary();
  return (
    <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
      <FairOverview {...props} />
    </Suspense>
  );
}
