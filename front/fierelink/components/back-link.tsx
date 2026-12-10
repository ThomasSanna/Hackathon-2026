import Link from "next/link";
import type { ReactNode } from "react";

import { Icon } from "@/components/ui/icon";

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <p className="mb-6 text-lg print:hidden">
      <Link href={href} className="inline-flex min-h-12 items-center gap-1 font-semibold text-primary underline">
        <Icon name="chevronLeft" className="size-5" />
        {children}
      </Link>
    </p>
  );
}
