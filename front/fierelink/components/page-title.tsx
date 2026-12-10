import type { ReactNode } from "react";

/** `level` 2 for pages inside a fair, whose name is already the page's h1. */
export function PageTitle({
  children,
  intro,
  level = 1,
}: {
  children: ReactNode;
  intro?: ReactNode;
  level?: 1 | 2;
}) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <div className="mb-8">
      <Heading className="text-3xl font-bold text-text-dark sm:text-4xl">{children}</Heading>
      {intro && <p className="mt-4 text-xl">{intro}</p>}
    </div>
  );
}

export function SectionTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="mb-4 text-2xl font-bold text-text-dark">
      {children}
    </h2>
  );
}
