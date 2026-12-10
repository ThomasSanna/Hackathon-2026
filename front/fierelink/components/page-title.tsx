import type { ReactNode } from "react";

export function PageTitle({ children, intro }: { children: ReactNode; intro?: ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="text-3xl font-bold text-text-dark sm:text-4xl">{children}</h1>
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
