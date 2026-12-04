import { GuideChat } from "@/components/guide/GuideChat";
import { getT, titleFrom } from "@/lib/i18n/server";

export const generateMetadata = titleFrom((t) => t.nav.guide);

export default async function GuidePage() {
  const t = await getT();
  return (
    <>
      <header className="px-5 pt-5">
        <p className="text-eyebrow uppercase text-coral-text">{t.guide.eyebrow}</p>
        <h1 className="mt-1.5 font-display text-heading-1">{t.guide.title}</h1>
        <p className="mt-3 text-body-lg text-ink-body">{t.guide.intro}</p>
      </header>
      <GuideChat />
    </>
  );
}
