import Link from "next/link";
import { getT } from "@/lib/i18n/server";

// Also handles every unmatched URL in the app
export default async function NotFound() {
  const t = await getT();
  return (
    <main className="px-5 pt-16 text-center">
      <p className="font-display text-numeral-lg text-coral">404</p>
      <h1 className="mt-4 font-display text-form-title">{t.notFound.title}</h1>
      <p className="mt-2 text-body-lg text-ink-muted">{t.notFound.body}</p>
      <Link
        href="/"
        className="mt-6 inline-flex h-12 items-center rounded-pill bg-ink px-6 text-button-md text-on-dark"
      >
        {t.notFound.back}
      </Link>
    </main>
  );
}
