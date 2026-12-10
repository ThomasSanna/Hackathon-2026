"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Icon, type IconName } from "@/components/ui/icon";

export type SideNavItem = {
  href: string;
  label: string;
  icon: IconName;
  /** Only this exact path is the item, not the pages below it. */
  exact?: boolean;
};

export type SideNavGroup = {
  label: string;
  items: SideNavItem[];
};

function isActive(pathname: string, item: SideNavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/**
 * Fair menu in a few named groups (doc/maquette-ui-ux). Always open beside the page on large
 * screens; on phones it folds behind one button, so the page content comes first.
 */
export function FairSideNav({
  label,
  toggleLabel,
  groups,
}: {
  label: string;
  toggleLabel: string;
  groups: SideNavGroup[];
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const current = groups.flatMap((group) => group.items).find((item) => isActive(pathname, item));

  return (
    <nav aria-label={label} className="print:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="fair-side-nav"
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 border-primary bg-bg-main px-4 text-left text-lg font-bold text-primary lg:hidden"
      >
        <Icon name="list" />
        <span className="flex-1">
          {toggleLabel}
          {current && <span className="block text-base font-semibold text-text-body">{current.label}</span>}
        </span>
        <Icon name="chevronRight" className={`size-5 transition-transform ${open ? "rotate-90" : ""}`} />
      </button>
      <div id="fair-side-nav" className={`${open ? "mt-3 block" : "hidden"} space-y-5 lg:mt-0 lg:block`}>
        {groups.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-1.5 text-sm font-bold tracking-wider text-primary uppercase">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setOpen(false)}
                      className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-lg transition-colors ${
                        active
                          ? "bg-primary font-bold text-text-light"
                          : "font-semibold text-text-body hover:bg-primary-light"
                      }`}
                    >
                      <Icon name={item.icon} className={`size-5 ${active ? "" : "text-primary"}`} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
