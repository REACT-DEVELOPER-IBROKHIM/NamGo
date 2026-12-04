"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useT } from "@/lib/i18n/client";

// Server errors reach the client as a generic message plus a digest, so the copy here stays generic too
export function ErrorState({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="px-5 pt-16 text-center">
      <h1 className="font-display text-form-title">{t.error.title}</h1>
      <p className="mt-2 text-body-lg text-ink-muted">{t.error.body}</p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          type="button"
          onClick={retry}
          className="h-12 rounded-pill bg-ink px-6 text-button-md text-on-dark"
        >
          {t.error.retry}
        </button>
        <Link
          href="/"
          className="flex h-12 items-center rounded-pill border-[1.5px] border-ink px-6 text-button-md"
        >
          {t.error.home}
        </Link>
      </div>
    </section>
  );
}
