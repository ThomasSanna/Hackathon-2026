import type { ReactNode } from "react";

import { SectionTitle } from "@/components/page-title";

export type BadgeTone = "neutral" | "primary" | "success" | "warning" | "danger";

const badgeStyles: Record<BadgeTone, string> = {
  neutral: "border-text-body bg-bg-main text-text-dark",
  primary: "border-primary bg-primary text-text-light",
  success: "border-success bg-success-light text-success",
  warning: "border-text-dark bg-secondary-light text-text-dark",
  danger: "border-danger bg-danger-light text-danger",
};

/** High-contrast status pill that always pairs text with border and background. */
export function StatusBadge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border-2 px-3 py-1 text-base font-semibold ${badgeStyles[tone]}`}
    >
      {children}
    </span>
  );
}

/** Titled dashboard section with optional right-aligned action. */
export function DashboardSection({
  id,
  title,
  intro,
  action,
  level,
  children,
}: {
  id: string;
  title: string;
  intro?: string;
  action?: ReactNode;
  /** Heading level, 3 on pages whose own title is an h2. */
  level?: 2 | 3;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-10 first:mt-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b-2 border-secondary pb-2">
        <div>
          <SectionTitle id={id} level={level}>
            {title}
          </SectionTitle>
          {intro && <p className="mt-1 text-lg text-text-body">{intro}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}

/** Single metric card for dashboard overviews. */
export function StatCard({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  tone?: "neutral" | "accent" | "warning";
}) {
  const border =
    tone === "accent"
      ? "border-primary bg-secondary-light/40"
      : tone === "warning"
        ? "border-danger bg-danger-light/50"
        : "border-secondary bg-bg-main";
  return (
    <div className={`rounded-xl border-2 p-4 ${border}`}>
      <p className="text-base font-medium text-text-body">{label}</p>
      <p className="mt-1 text-xl font-bold break-words text-text-dark sm:text-2xl">{value}</p>
    </div>
  );
}

/**
 * `wideValues` for amounts such as "12 345,67 €": one per row on narrow phones, so a number is
 * never cut in two (its spaces do not break).
 */
export function StatGrid({ children, wideValues = false }: { children: ReactNode; wideValues?: boolean }) {
  const columns = wideValues
    ? "grid-cols-1 min-[30rem]:grid-cols-2 lg:grid-cols-4"
    : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";
  return <div className={`grid gap-4 ${columns} [&>*]:min-w-0`}>{children}</div>;
}

/** Consistent empty-state block with an optional primary CTA. */
export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-secondary bg-bg-main p-6">
      <p className="text-lg text-text-body">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Framed container used for CRUD detail cards and sub-forms. */
export function DetailCard({
  title,
  badge,
  actions,
  level = 3,
  children,
}: {
  title?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  /** Heading level, 4 inside a section that is itself an h3. */
  level?: 3 | 4;
  children: ReactNode;
}) {
  const Heading = level === 3 ? "h3" : "h4";
  return (
    <div className="rounded-xl border-2 border-secondary bg-bg-main p-5">
      {(title || badge || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {title && <Heading className="text-xl font-bold text-text-dark">{title}</Heading>}
            {badge}
          </div>
          {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
