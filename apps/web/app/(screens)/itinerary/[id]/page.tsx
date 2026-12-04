import { BackLink } from "@/components/BackLink";
import { ScreenStub } from "@/components/ScreenStub";
import { getT, titleFrom } from "@/lib/i18n/server";

export const generateMetadata = titleFrom((t) => t.itinerary.title);

export default async function ItineraryPage() {
  const t = await getT();
  return (
    <>
      <header className="px-5 pt-5">
        <BackLink href="/trip" />
      </header>
      <ScreenStub title={t.itinerary.title}>{t.itinerary.body}</ScreenStub>
    </>
  );
}
