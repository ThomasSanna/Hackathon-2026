import type { Metadata } from "next";
import { Suspense } from "react";

import { AnnouncementsManager } from "@/components/dashboard/communication/announcements-manager";
import { LocalOffersManager } from "@/components/dashboard/communication/local-offers-manager";
import { DashboardSection } from "@/components/dashboard/shell";
import { api } from "@/lib/api/client";
import { allPages } from "@/lib/api/pages";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { expectData, requireUser } from "@/lib/session";

import {
  deleteAnnouncement,
  deleteLocalOffer,
  saveAnnouncement,
  saveLocalOffer,
  setAnnouncementPublished,
} from "./actions";

type Props = PageProps<"/[lang]/dashboard/fairs/[id]/communication">;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).dashboard.navCommunication };
}

async function Communication({ params }: Props) {
  const [{ id }, locale, dict] = await Promise.all([params, getLocale(), getDictionary()]);
  const t = dict.communication;
  const { headers } = await requireUser(locale);
  const fair = expectData(
    await api.GET("/api/v1/fairs/{item_id}", { headers, params: { path: { item_id: id } } }),
    locale,
  );
  const [announcements, offers] = await Promise.all([
    allPages(async (limit, offset) =>
      expectData(
        await api.GET("/api/v1/fairs/{parent_id}/announcements", {
          headers,
          params: { path: { parent_id: id }, query: { limit, offset } },
        }),
        locale,
      ),
    ),
    allPages(async (limit, offset) =>
      expectData(
        await api.GET("/api/v1/organizations/{parent_id}/local-offers", {
          headers,
          params: { path: { parent_id: fair.organization_id }, query: { limit, offset } },
        }),
        locale,
      ),
    ),
  ]);
  const shared = {
    communication: t,
    common: dict.common,
    enums: dict.enums,
    dashboard: dict.dashboard,
    errors: dict.errors,
  };

  return (
    <>
      <DashboardSection id="announcements" title={t.announcementsTitle} intro={t.announcementsIntro}>
        <AnnouncementsManager
          // Newest first: the list reads like a news feed.
          announcements={[...announcements].reverse()}
          onSave={saveAnnouncement.bind(null, id)}
          onPublish={setAnnouncementPublished}
          onDelete={deleteAnnouncement}
          locale={locale}
          dict={shared}
        />
      </DashboardSection>
      <DashboardSection id="local-offers" title={t.offersTitle} intro={t.offersIntro}>
        <LocalOffersManager
          offers={offers.filter((offer) => offer.fair_id === null || offer.fair_id === id)}
          onSave={saveLocalOffer.bind(null, fair.organization_id, id)}
          onDelete={deleteLocalOffer}
          locale={locale}
          dict={shared}
        />
      </DashboardSection>
    </>
  );
}

export default async function FairCommunicationPage(props: Props) {
  const dict = await getDictionary();
  return (
    <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
      <Communication {...props} />
    </Suspense>
  );
}
