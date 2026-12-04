import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { ScreenStub } from "@/components/ScreenStub";

export default async function EventPage({ params }: PageProps<"/events/[id]">) {
  const { id } = await params;

  return (
    <>
      <header className="px-5 pt-5">
        <BackLink href="/" />
      </header>
      <ScreenStub title="Event details">
        <p>Dates, venues and program highlights for “{id}”.</p>
        <Link
          href={`/events/${id}/plan`}
          className="mt-6 flex h-14 items-center justify-center rounded-pill bg-ink text-button-lg text-on-dark"
        >
          Plan my visit
        </Link>
      </ScreenStub>
    </>
  );
}
