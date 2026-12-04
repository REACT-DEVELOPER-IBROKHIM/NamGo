import { ScreenStub } from "@/components/ScreenStub";
import { getT, titleFrom } from "@/lib/i18n/server";

export const generateMetadata = titleFrom((t) => t.nav.map);

export default async function MapPage() {
  const t = await getT();
  return <ScreenStub title={t.map.title}>{t.map.body}</ScreenStub>;
}
