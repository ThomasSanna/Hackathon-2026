import type { ReactNode } from "react";

import { Icon, type IconName } from "@/components/ui/icon";

const tones = {
  info: "border-primary bg-primary-light",
  success: "border-success bg-success-light",
  error: "border-danger bg-danger-light",
} as const;

const icons: Record<keyof typeof tones, { name: IconName; color: string }> = {
  info: { name: "bell", color: "text-primary" },
  success: { name: "check", color: "text-success" },
  error: { name: "alert", color: "text-danger" },
};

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
      className={`flex gap-3 rounded-2xl border-2 p-5 text-lg text-text-dark ${tones[tone]}`}
    >
      <Icon name={icons[tone].name} className={`mt-0.5 size-6 ${icons[tone].color}`} />
      <div className="min-w-0 flex-1">
        {title && <p className="font-bold">{title}</p>}
        {children}
      </div>
    </div>
  );
}
