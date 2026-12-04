import { LanguageIcon, PinIcon } from "@/components/icons";
import { setLocale } from "@/lib/i18n/actions";
import { LANGUAGE_NAMES, LOCALES } from "@/lib/i18n/config";
import { getLocale, getT } from "@/lib/i18n/server";
import { HeaderMenu } from "./HeaderMenu";
import { Logo } from "./Logo";

export async function HomeHeader() {
  const [t, locale] = await Promise.all([getT(), getLocale()]);

  return (
    <header className="px-5 pt-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="font-display text-wordmark">NamGo</span>
        </div>
        <div className="flex gap-2">
          <HeaderMenu
            id="language-menu"
            label={t.menu.current(t.menu.language, LANGUAGE_NAMES[locale])}
            icon={<LanguageIcon />}
            title={t.menu.language}
            options={LOCALES.map((code) => ({
              label: LANGUAGE_NAMES[code],
              lang: code,
              selected: code === locale,
              action: setLocale.bind(null, code),
            }))}
          />
          {/* Only Namangan exists so far; the menu says so instead of doing nothing */}
          <HeaderMenu
            id="city-menu"
            label={t.menu.current(t.menu.city, t.menu.namangan)}
            icon={<PinIcon width={18} height={18} />}
            title={t.menu.city}
            options={[{ label: t.menu.namangan, selected: true }]}
          />
        </div>
      </div>
      <h1 className="mt-4 font-display text-form-title">{t.home.title}</h1>
    </header>
  );
}
