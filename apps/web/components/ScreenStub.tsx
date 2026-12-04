import type { ReactNode } from "react";

// Placeholder body for routes that exist but aren't built yet
export function ScreenStub({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="px-5 pt-5">
      <p className="text-eyebrow uppercase text-ink-muted">Coming soon</p>
      <h1 className="mt-1.5 font-display text-heading-1">{title}</h1>
      {children && <div className="mt-4 text-body-lg text-ink-body">{children}</div>}
    </section>
  );
}
