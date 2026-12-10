"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Icon, type IconName } from "@/components/ui/icon";

export type VolunteerTab = {
  href: string;
  label: string;
  icon: IconName;
  /** A part of a page (#open-shifts): never marked as the current page. */
  anchor?: boolean;
};

/**
 * Volunteer space menu, kept under the thumb on phones (doc/maquette-ui-ux, Bénévole): a bar
 * fixed at the bottom of the screen; above the content on larger screens.
 */
export function VolunteerTabs({ label, tabs }: { label: string; tabs: VolunteerTab[] }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label={label}
      data-bottom-bar
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-line bg-bg-main/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(60_30_80/0.12)] backdrop-blur md:static md:mb-8 md:border-0 md:bg-transparent md:pb-0 md:shadow-none md:backdrop-blur-none print:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-3 md:mx-0 md:flex md:max-w-none md:gap-3">
        {tabs.map((tab) => {
          const current = !tab.anchor && pathname === tab.href;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={current ? "page" : undefined}
                className={`group flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 text-sm font-bold md:min-h-12 md:flex-row md:gap-2 md:rounded-xl md:border-2 md:px-4 md:text-lg ${
                  current
                    ? "text-primary md:border-primary md:bg-primary md:text-text-light"
                    : "text-text-body hover:text-primary md:border-line md:bg-bg-main md:hover:bg-primary-light"
                }`}
              >
                <span
                  className={`grid h-8 w-14 place-items-center rounded-full transition-colors md:h-auto md:w-auto md:bg-transparent ${
                    current ? "bg-secondary-light" : "group-hover:bg-primary-light"
                  }`}
                >
                  <Icon name={tab.icon} className="size-6 md:size-5" />
                </span>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
