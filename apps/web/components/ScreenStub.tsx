import type { ReactNode } from "react";
import { getT } from "@/lib/i18n/server";

// Placeholder body for routes that exist but aren't built yet
export async function ScreenStub({ title, children }: { title: string; children?: ReactNode }) {
  const t = await getT();
  return (
    <section className="px-5 pt-5">
      <p className="text-eyebrow uppercase text-ink-muted">{t.common.comingSoon}</p>
      <h1 className="mt-1.5 font-display text-heading-1">{title}</h1>
      {children && <div className="mt-4 text-body-lg text-ink-body">{children}</div>}
    </section>
  );
}
