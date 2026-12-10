"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";

import { Icon } from "@/components/ui/icon";
import { fill } from "@/lib/i18n/format";

export type FillShift = {
  id: string;
  /** "09:00 – 13:00". */
  time: string;
  title: string;
  place: string;
  active: number;
  required: number;
  missing: number;
};

export type FillDay = {
  /** "2027-07-10", stable key of the tab. */
  day: string;
  /** "Sat 10 Jul", as the tab reads. */
  label: string;
  shifts: FillShift[];
};

/** Templates filled in here, since a server page cannot hand functions to this component. */
export type ShiftFillLabels = {
  tabs: string;
  /** "{active} of {required} volunteers". */
  count: string;
  full: string;
  /** "{missing} missing". */
  missing: string;
  /** Tab badge for a day with gaps: "{count} to fill". */
  dayGaps: string;
  dayFull: string;
};

/**
 * How full each volunteer shift is, one tab per fair day (WAI-ARIA tabs: arrow keys move
 * between days). Each row says in words whether the shift is full or how many are missing.
 */
export function ShiftFill({ days, labels, shiftsHref }: { days: FillDay[]; labels: ShiftFillLabels; shiftsHref: string }) {
  const firstWithGaps = Math.max(
    0,
    days.findIndex((day) => day.shifts.some((shift) => shift.missing > 0)),
  );
  const [selected, setSelected] = useState(firstWithGaps);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const moves: Record<string, number> = {
      ArrowRight: selected + 1,
      ArrowLeft: selected - 1,
      Home: 0,
      End: days.length - 1,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = (moves[event.key] + days.length) % days.length;
    setSelected(next);
    tabs.current[next]?.focus();
  }

  const day = days[selected];

  return (
    <div>
      <div role="tablist" aria-label={labels.tabs} className="flex gap-2 overflow-x-auto pb-1">
        {days.map((item, index) => {
          const gaps = item.shifts.filter((shift) => shift.missing > 0).length;
          const active = index === selected;
          return (
            <button
              key={item.day}
              ref={(element) => {
                tabs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${index}`}
              aria-selected={active}
              aria-controls={`${baseId}-panel`}
              tabIndex={active ? 0 : -1}
              onClick={() => setSelected(index)}
              onKeyDown={onKeyDown}
              className={`flex min-h-14 shrink-0 flex-col items-start justify-center rounded-xl border-2 px-4 py-2 text-left transition-colors ${
                active
                  ? "border-primary bg-primary text-text-light"
                  : "border-line bg-bg-main text-text-dark hover:border-primary hover:bg-primary-light"
              }`}
            >
              <span className="text-lg font-bold first-letter:uppercase">{item.label}</span>
              <span className="flex items-center gap-1 text-base font-semibold">
                <Icon name={gaps ? "alert" : "check"} className="size-4" />
                {gaps ? fill(labels.dayGaps, { count: gaps }) : labels.dayFull}
              </span>
            </button>
          );
        })}
      </div>

      {day && (
        <div
          role="tabpanel"
          id={`${baseId}-panel`}
          aria-labelledby={`${baseId}-tab-${selected}`}
          tabIndex={0}
          className="mt-4 rounded-2xl focus-visible:outline-offset-4"
        >
          <ul className="space-y-3">
          {day.shifts.map((shift) => {
            const percent = shift.required ? Math.min(100, Math.round((shift.active / shift.required) * 100)) : 100;
            const full = shift.missing === 0;
            return (
              <li key={shift.id}>
                <Link
                  href={`${shiftsHref}/${shift.id}`}
                  className="grid gap-3 rounded-2xl border-2 border-line bg-bg-main p-4 transition-colors hover:border-primary md:grid-cols-[9.5rem_minmax(0,1fr)_14rem] md:items-center"
                >
                  <span className="flex items-center gap-2 text-lg font-bold whitespace-nowrap text-text-dark">
                    <Icon name="clock" className="size-5 text-primary" />
                    {shift.time}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-lg font-bold text-text-dark">{shift.title}</span>
                    {shift.place && (
                      <span className="flex items-center gap-1.5 text-base text-text-body">
                        <Icon name="pin" className="size-4 shrink-0 text-primary" />
                        {shift.place}
                      </span>
                    )}
                  </span>
                  <span className="space-y-1.5">
                    <span aria-hidden="true" className="block h-3 overflow-hidden rounded-full bg-sand">
                      <span
                        className={`block h-full origin-left animate-grow rounded-full ${full ? "bg-maquis" : "bg-terracotta"}`}
                        style={{ width: `${percent}%` }}
                      />
                    </span>
                    <span className="flex flex-wrap items-center justify-between gap-x-3 text-base">
                      <span className="text-text-body">{fill(labels.count, { active: shift.active, required: shift.required })}</span>
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${full ? "text-maquis-dark" : "text-terracotta-dark"}`}
                      >
                        <Icon name={full ? "check" : "alert"} className="size-4" />
                        {full ? labels.full : fill(labels.missing, { missing: shift.missing })}
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
          </ul>
        </div>
      )}
    </div>
  );
}
