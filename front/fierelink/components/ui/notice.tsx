import type { ReactNode } from "react";

const tones = {
  info: "border-primary bg-bg-main",
  success: "border-success bg-success-light",
  error: "border-danger bg-danger-light",
} as const;

/** A message announced by screen readers when it appears. */
export function Notice({
  tone = "info",
  title,
  children,
}: {
  tone?: keyof typeof tones;
  title?: string;
  children?: ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-xl border-l-8 p-5 text-lg text-text-dark ${tones[tone]}`}
    >
      {title && <p className="font-bold">{title}</p>}
      {children}
    </div>
  );
}
