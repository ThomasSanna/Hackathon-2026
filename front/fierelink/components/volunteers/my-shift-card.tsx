import type { ReactNode } from "react";

import { Icon } from "@/components/ui/icon";

/**
 * One of the volunteer's own shifts, read at a glance on a phone: a date tile, what and where,
 * the status in words, whom to call, then the yes/no answer.
 */
export function MyShiftCard({
  weekday,
  dayNumber,
  title,
  when,
  place,
  fair,
  status,
  call,
  contact,
  past = false,
  children,
}: {
  /** "sam." */
  weekday: string;
  /** "10" */
  dayNumber: string;
  title: string;
  /** Full date and time range, for every reader. */
  when: string;
  place?: string;
  fair: string;
  status: ReactNode;
  call?: { href: string; label: string };
  /** Contact without a phone number: their name only. */
  contact?: string;
  past?: boolean;
  children?: ReactNode;
}) {
  return (
    <article
      className={`flex gap-4 rounded-2xl border-2 p-4 shadow-card sm:p-5 ${
        past ? "border-line bg-cream" : "border-line bg-bg-main"
      }`}
    >
      <p
        aria-hidden="true"
        className={`flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl leading-tight ${
          past ? "bg-sand text-text-body" : "bg-primary-light text-primary"
        }`}
      >
        <span className="text-sm font-bold uppercase">{weekday}</span>
        <span className="font-display text-2xl font-extrabold">{dayNumber}</span>
      </p>
      <div className="min-w-0 flex-1 space-y-1.5 text-lg">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="font-display text-xl font-extrabold text-text-dark">{title}</h3>
          {status}
        </div>
        <p className="flex items-start gap-2 font-semibold">
          <Icon name="clock" className="mt-0.5 size-5 shrink-0 text-primary" />
          {when}
        </p>
        {place && (
          <p className="flex items-start gap-2">
            <Icon name="pin" className="mt-0.5 size-5 shrink-0 text-primary" />
            {place}
          </p>
        )}
        <p className="flex items-start gap-2 text-base text-text-body">
          <Icon name="flag" className="mt-0.5 size-4 shrink-0 text-primary" />
          {fair}
        </p>
        {call && (
          <p className="pt-2">
            <a
              href={call.href}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-primary px-4 py-2 text-lg font-bold text-primary hover:bg-primary-light"
            >
              <Icon name="phone" className="size-5" />
              {call.label}
            </a>
          </p>
        )}
        {contact && <p className="text-lg">{contact}</p>}
        {children && <div className="flex flex-wrap gap-3 pt-2">{children}</div>}
      </div>
    </article>
  );
}
