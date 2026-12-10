"use client";

import { useEffect, useRef, useState, useTransition } from "react";

import { EmptyState } from "@/components/dashboard/shell";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import type { ActionState } from "@/lib/api/errors";

export type OpenShiftItem = {
  id: string;
  title: string;
  when: string;
  place: string;
  fair: string;
  places: string;
  /** Only one place left: the pill says so in a warmer colour, and in words. */
  lastPlace: boolean;
  /** Fair day ("2027-07-10") and its short name ("samedi 10 juillet"), for the day filter. */
  day: string;
  dayLabel: string;
  skill?: { text: string; ok: boolean };
};

// Top stripe of each card, in the festive colours of the mockup: decoration, never a meaning.
const stripes = ["bg-primary", "bg-maquis", "bg-terracotta", "bg-secondary"];
const confettiColors = ["#5a3378", "#d5b57b", "#b4532a", "#2f6b4f"];

/** A short burst of paper confetti when a shift is taken, unless the device asks for less motion. */
function Confetti() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {Array.from({ length: 36 }, (_, index) => (
        <span
          key={index}
          className="absolute -top-4 block h-3.5 w-2 animate-fall rounded-sm"
          style={{
            left: `${(index * 37) % 100}%`,
            background: confettiColors[index % confettiColors.length],
            animationDelay: `${(index % 9) * 60}ms`,
            animationDuration: `${1.3 + (index % 5) * 0.15}s`,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Shifts a volunteer can take with one tap. The outcome is announced above the list, which
 * stays in place: the taken shift itself leaves the list and moves to "my shifts".
 */
export function OpenShiftList({
  shifts,
  take,
  labels,
  errors,
}: {
  shifts: OpenShiftItem[];
  take: (shiftId: string) => Promise<ActionState>;
  labels: {
    take: string;
    takeNamed: string;
    taken: string;
    empty: string;
    sending: string;
    filter: string;
    allDays: string;
  };
  errors: Record<string, string>;
}) {
  const [outcome, setOutcome] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState(0);
  const [, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const days = [...new Map(shifts.map((shift) => [shift.day, shift.dayLabel])).entries()];
  const visible = day ? shifts.filter((shift) => shift.day === day) : shifts;

  function onTake(shiftId: string) {
    setBusy(shiftId);
    startTransition(async () => {
      const result = await take(shiftId);
      if (result.status === "error") {
        setOutcome({ tone: "error", text: errors[result.code] ?? errors.server_error });
      } else {
        setOutcome({ tone: "success", text: labels.taken });
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          setCelebrate(Date.now());
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setCelebrate(0), 2200);
        }
      }
      setBusy(null);
    });
  }

  return (
    <div className="space-y-4">
      {celebrate > 0 && <Confetti key={celebrate} />}
      <div aria-live="polite">{outcome && <Notice tone={outcome.tone}>{outcome.text}</Notice>}</div>

      {days.length > 1 && (
        <div role="group" aria-label={labels.filter} className="flex flex-wrap gap-2">
          {[[null, labels.allDays] as const, ...days].map(([value, label]) => {
            const pressed = day === value;
            return (
              <button
                key={value ?? "all"}
                type="button"
                aria-pressed={pressed}
                onClick={() => setDay(value)}
                className={`min-h-12 rounded-full border-2 px-4 text-lg font-bold first-letter:uppercase ${
                  pressed
                    ? "border-primary bg-primary text-text-light"
                    : "border-primary bg-bg-main text-primary hover:bg-primary-light"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState icon="heart" message={labels.empty} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {visible.map((shift, index) => (
            <li
              key={shift.id}
              className="animate-rise"
              style={{ animationDelay: `${Math.min(index, 6) * 60}ms`, animationFillMode: "backwards" }}
            >
              <article className="lift flex h-full flex-col overflow-hidden rounded-2xl border-2 border-line bg-bg-main shadow-card">
                <span aria-hidden="true" className={`h-2 ${stripes[index % stripes.length]}`} />
                <div className="flex flex-1 flex-col gap-2 p-5 text-lg">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-xl font-extrabold text-text-dark">{shift.title}</h3>
                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-base font-bold ${
                        shift.lastPlace ? "bg-warning-light text-warning" : "bg-primary-light text-primary"
                      }`}
                    >
                      {shift.places}
                    </span>
                  </div>
                  <p className="flex items-start gap-2 font-semibold">
                    <Icon name="clock" className="mt-0.5 size-5 shrink-0 text-primary" />
                    {shift.when}
                  </p>
                  {shift.place && (
                    <p className="flex items-start gap-2">
                      <Icon name="pin" className="mt-0.5 size-5 shrink-0 text-primary" />
                      {shift.place}
                    </p>
                  )}
                  <p className="text-base text-text-body">{shift.fair}</p>
                  {shift.skill && (
                    <p
                      className={`flex items-center gap-1.5 text-base font-semibold ${
                        shift.skill.ok ? "text-maquis-dark" : "text-text-body"
                      }`}
                    >
                      <Icon name={shift.skill.ok ? "check" : "star"} className="size-4" />
                      {shift.skill.text}
                    </p>
                  )}
                  <div className="mt-auto pt-3">
                    <Button
                      type="button"
                      className="w-full"
                      disabled={busy !== null}
                      aria-label={labels.takeNamed.replace("{name}", `${shift.title}, ${shift.when}`)}
                      onClick={() => onTake(shift.id)}
                    >
                      <Icon name="heart" className="size-5" />
                      {busy === shift.id ? labels.sending : labels.take}
                    </Button>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
