import type { ReactNode } from "react";

const tones = {
  info: {
    box: "border-track border-l-primary bg-bg-main",
    symbol: "i",
    badge: "bg-primary text-white",
  },
  success: {
    box: "border-[#CBE5D4] border-l-success bg-success-light",
    symbol: "✓",
    badge: "bg-success text-white",
  },
  error: {
    box: "border-[#F5B7B7] border-l-danger bg-danger-light",
    symbol: "!",
    badge: "bg-danger text-white",
  },
} as const;

/** A message announced by screen readers with clear icon + accent bar + warm rounded card. */
export function Notice({
  tone = "info",
  title,
  children,
}: {
  tone?: keyof typeof tones;
  title?: string;
  children?: ReactNode;
}) {
  const style = tones[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3.5 rounded-[16px] border border-l-[6px] p-5 text-base text-text-dark shadow-[0_4px_14px_rgba(60,30,10,0.05)] ${style.box}`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${style.badge}`}
      >
        {style.symbol}
      </span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-bold">{title}</p>}
        {children}
      </div>
    </div>
  );
}
