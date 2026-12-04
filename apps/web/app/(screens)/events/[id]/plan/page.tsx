import type { Metadata } from "next";
import { BackLink } from "@/components/BackLink";
import { ScreenStub } from "@/components/ScreenStub";

export const metadata: Metadata = { title: "Plan my visit" };

// Nested under the event so the plan always knows which event it's for
export default async function PlanPage({ params }: PageProps<"/events/[id]/plan">) {
  const { id } = await params;

  return (
    <>
      <header className="px-5 pt-5">
        <BackLink href={`/events/${id}`} />
      </header>
      <ScreenStub title="Plan my visit">
        Arrival date, days, starting point, travel mode, budget and interests.
      </ScreenStub>
    </>
  );
}
