import Link from "next/link";

/** Filters of a dashboard list as links, so each filtered view has its own address. */
export function FilterNav({
  label,
  items,
}: {
  label: string;
  items: { href: string; label: string; count: number; active: boolean }[];
}) {
  return (
    <nav aria-label={label} className="mb-6">
      <ul className="flex flex-wrap gap-3">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={
                item.active
                  ? "inline-flex min-h-12 items-center rounded-lg bg-primary px-4 py-2 text-base font-bold text-text-light"
                  : "inline-flex min-h-12 items-center rounded-lg border-2 border-primary bg-bg-main px-4 py-2 text-base font-semibold text-primary hover:bg-secondary-light"
              }
            >
              {`${item.label} (${item.count})`}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
