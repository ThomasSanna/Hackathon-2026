import Link from "next/link";
import type { ComponentPropsWithRef, ReactNode } from "react";

type Variant = "primary" | "secondary" | "accent";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-3 text-center text-lg font-bold transition-[background-color,transform] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 disabled:active:scale-100";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-text-light hover:bg-primary-dark",
  secondary: "border-2 border-primary bg-bg-main text-primary hover:bg-primary-light",
  /** Gold, with black text: for actions laid on a photo or a violet background. */
  accent: "bg-secondary text-text-dark hover:bg-secondary-light",
};

export function buttonClass(variant: Variant = "primary"): string {
  return `${base} ${variants[variant]}`;
}

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentPropsWithRef<"button"> & { variant?: Variant }) {
  return <button className={`${buttonClass(variant)} ${className}`} {...props} />;
}

export function ButtonLink({
  href,
  variant = "primary",
  children,
}: {
  href: string;
  variant?: Variant;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={buttonClass(variant)}>
      {children}
    </Link>
  );
}
