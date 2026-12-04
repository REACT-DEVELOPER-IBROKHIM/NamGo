import { BackLink } from "@/components/BackLink";
import { ScreenStub } from "@/components/ScreenStub";
import { getT, titleFrom } from "@/lib/i18n/server";

export const generateMetadata = titleFrom((t) => t.event.planVisit);

// Nested under the event so the plan always knows which event it's for
export default async function PlanPage({ params }: PageProps<"/events/[id]/plan">) {
  const [{ id }, t] = await Promise.all([params, getT()]);

  return (
    <>
      <header className="px-5 pt-5">
        <BackLink href={`/events/${id}`} />
      </header>
      <ScreenStub title={t.event.planVisit}>{t.plan.body}</ScreenStub>
    </>
  );
}
