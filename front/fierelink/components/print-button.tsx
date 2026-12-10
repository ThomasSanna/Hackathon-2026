"use client";

import { Button } from "@/components/ui/button";

/** Opens the browser's print window, where the report can also be saved as PDF. */
export function PrintButton({ label }: { label: string }) {
  return (
    <Button type="button" className="no-print" onClick={() => window.print()}>
      {label}
    </Button>
  );
}
