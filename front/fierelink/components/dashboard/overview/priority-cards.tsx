import Link from "next/link";

import { Icon, type IconName } from "@/components/ui/icon";

export type Priority = {
  icon: IconName;
  count: number;
  /** "Registrations to review", read after the number. */
  label: string;
  /** Verb of the link: "Review", "Call back"... */
  action: string;
  href: string;
};

/**
 * What needs the organizer now, most pressing first. Only the items with something to do are
 * shown; close to the fair they are marked urgent, in words and not only in colour.
 */
export function PriorityCards({
  items,
  urgent,
  urgentLabel,
  emptyLabel,
}: {
  items: Priority[];
  urgent: boolean;
  urgentLabel: string;
  emptyLabel: string;
}) {
  const pending = items.filter((item) => item.count > 0);
  if (pending.length === 0) {
    return (
      <p className="flex items-center gap-3 rounded-2xl border-2 border-maquis bg-maquis-light p-5 text-lg font-bold text-maquis-dark">
        <Icon name="check" />
        {emptyLabel}
      </p>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {pending.map((item, index) => (
        <li
          key={item.href}
          className="animate-rise"
          style={{ animationDelay: `${index * 60}ms`, animationFillMode: "backwards" }}
        >
          <Link
            href={item.href}
            className={`lift group flex h-full flex-col gap-3 rounded-2xl border-2 bg-bg-main p-5 shadow-card ${
              urgent ? "border-terracotta" : "border-line hover:border-primary"
            }`}
          >
            <span className="flex items-start justify-between gap-3">
              <span
                className={`grid size-12 shrink-0 place-items-center rounded-xl ${
                  urgent ? "bg-terracotta-light text-terracotta-dark" : "bg-primary-light text-primary"
                }`}
              >
                <Icon name={item.icon} />
              </span>
              {urgent && (
                <span className="inline-flex items-center gap-1 rounded-full bg-terracotta px-3 py-1 text-base font-bold text-text-light">
                  <Icon name="flame" className="size-4" />
                  {urgentLabel}
                </span>
              )}
            </span>
            <span className="text-lg text-text-body">
              <span className="block font-display text-4xl font-extrabold text-text-dark">{item.count}</span>
              {item.label}
            </span>
            <span className="mt-auto inline-flex items-center gap-1.5 text-lg font-bold text-primary group-hover:underline">
              {item.action}
              <Icon name="arrowRight" className="size-5 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
