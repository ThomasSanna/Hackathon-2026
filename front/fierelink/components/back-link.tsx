import Link from "next/link";
import type { ReactNode } from "react";

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <p className="mb-6 text-lg print:hidden">
      <Link href={href} className="inline-flex min-h-12 items-center underline">
        <span aria-hidden="true">←&nbsp;</span>
        {children}
      </Link>
    </p>
  );
}
