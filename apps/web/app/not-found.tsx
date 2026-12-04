import Link from "next/link";

// Also handles every unmatched URL in the app
export default function NotFound() {
  return (
    <main className="px-5 pt-16 text-center">
      <p className="font-display text-numeral-lg text-coral">404</p>
      <h1 className="mt-4 font-display text-form-title">This page doesn’t exist</h1>
      <p className="mt-2 text-body-lg text-ink-muted">
        The link may be old, or the event has ended.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-12 items-center rounded-pill bg-ink px-6 text-button-md text-on-dark"
      >
        Back to Explore
      </Link>
    </main>
  );
}
