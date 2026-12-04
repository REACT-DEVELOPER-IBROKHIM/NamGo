import { ScreenStub } from "@/components/ScreenStub";
import { getT, titleFrom } from "@/lib/i18n/server";

export const generateMetadata = titleFrom((t) => t.nav.trip);

export default async function TripPage() {
  const t = await getT();
  return <ScreenStub title={t.nav.trip}>{t.trip.body}</ScreenStub>;
}
