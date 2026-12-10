"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type FairNavItem = {
  href: string;
  label: string;
  exact?: boolean;
};

/** Horizontal wrapping module navigation for a fair, shared by every organizer screen. */
export function FairNav({ label, items }: { label: string; items: FairNavItem[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label={label} className="mb-8 border-b-2 border-secondary pb-4 print:hidden">
      <ul className="flex flex-wrap gap-3">
        {items.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "inline-flex min-h-12 items-center rounded-lg bg-primary px-5 py-2.5 text-lg font-bold text-text-light"
                    : "inline-flex min-h-12 items-center rounded-lg border-2 border-primary bg-bg-main px-5 py-2.5 text-lg font-semibold text-primary hover:bg-secondary-light"
                }
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
