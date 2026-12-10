import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export type ProgressStep = {
  label: string;
  done: boolean;
  /** Page where the step is done. */
  href: string;
};

/**
 * Where the preparation of the fair stands, step by step, worked out from its real data: each
 * step says in words whether it is done, and the first one left is offered as the next action.
 */
export function FairProgress({
  steps,
  summary,
  doneLabel,
  todoLabel,
  nextLabel,
  allDoneLabel,
}: {
  steps: ProgressStep[];
  /** "6 of 9 steps done", already filled in. */
  summary: string;
  doneLabel: string;
  todoLabel: string;
  /** "Next step: {step}" with the step still to fill in. */
  nextLabel: (step: string) => string;
  allDoneLabel: string;
}) {
  const done = steps.filter((step) => step.done).length;
  const percent = steps.length ? Math.round((done / steps.length) * 100) : 0;
  const next = steps.find((step) => !step.done);

  return (
    <div className="rounded-2xl border-2 border-line bg-bg-main p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-xl font-bold text-text-dark">{summary}</p>
        <p aria-hidden="true" className="font-display text-3xl font-extrabold text-primary">
          {percent}%
        </p>
      </div>
      <div aria-hidden="true" className="mt-3 h-4 overflow-hidden rounded-full bg-sand">
        <div
          className="h-full origin-left animate-grow rounded-full bg-linear-to-r from-primary to-maquis"
          style={{ width: `${percent}%` }}
        />
      </div>

      <ol className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {steps.map((step) => (
          <li key={step.label}>
            <Link
              href={step.href}
              className={`flex min-h-12 items-center gap-3 rounded-xl border-2 px-3 py-2 text-lg transition-colors ${
                step.done
                  ? "border-maquis-light bg-maquis-light text-text-dark hover:border-maquis"
                  : "border-line bg-bg-main font-semibold text-text-dark hover:border-primary hover:bg-primary-light"
              }`}
            >
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-full ${
                  step.done ? "bg-maquis text-text-light" : "border-2 border-text-muted text-text-muted"
                }`}
              >
                <Icon name={step.done ? "check" : "arrowRight"} className="size-5" />
              </span>
              <span className="flex-1">
                {step.label}
                <span className="sr-only"> — {step.done ? doneLabel : todoLabel}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <div className="mt-5">
        {next ? (
          <ButtonLink href={next.href}>
            <Icon name="arrowRight" className="size-5" />
            {nextLabel(next.label)}
          </ButtonLink>
        ) : (
          <p className="flex items-center gap-2 text-lg font-bold text-maquis-dark">
            <Icon name="trophy" />
            {allDoneLabel}
          </p>
        )}
      </div>
    </div>
  );
}
