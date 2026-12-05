import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/PageSkeleton";
import { StepScreen } from "@/components/trip/StepScreen";
import { STEPS } from "@/components/trip/steps";
import { today } from "@/lib/clock";
import { titleFrom } from "@/lib/i18n/server";

export const generateMetadata = titleFrom((t) => t.trip.arrange);

export default async function SetupStepPage({
  params,
  searchParams,
}: PageProps<"/trip/setup/[step]">) {
  const [{ step }, { pick }] = await Promise.all([params, searchParams]);
  const index = (STEPS as readonly string[]).indexOf(step);
  if (index === -1) notFound();

  return (
    <StepScreen
      key={step}
      step={STEPS[index]}
      today={today()}
      pick={typeof pick === "string" ? pick : undefined}
      skeleton={<PageSkeleton />}
    />
  );
}
