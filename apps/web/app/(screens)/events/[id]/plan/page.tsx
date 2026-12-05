import { redirect } from "next/navigation";

// The plan starts with the five setup questions, with this event already picked
export default async function PlanPage({ params }: PageProps<"/events/[id]/plan">) {
  const { id } = await params;
  redirect(`/trip/setup/when?pick=event:${id}`);
}
