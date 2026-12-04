import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { ScreenStub } from "@/components/ScreenStub";
import { getT } from "@/lib/i18n/server";

export default async function EventPage({ params }: PageProps<"/events/[id]">) {
  const [{ id }, t] = await Promise.all([params, getT()]);

  return (
    <>
      <header className="px-5 pt-5">
        <BackLink href="/" />
      </header>
      <ScreenStub title={t.event.title}>
        <p>{t.event.body(id)}</p>
        <Link
          href={`/events/${id}/plan`}
          className="mt-6 flex h-14 items-center justify-center rounded-pill bg-ink text-button-lg text-on-dark"
        >
          {t.event.planVisit}
        </Link>
      </ScreenStub>
    </>
  );
}
