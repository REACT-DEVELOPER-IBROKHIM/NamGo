import { LanguageIcon, PinIcon } from "@/components/icons";
import { HeaderMenu } from "./HeaderMenu";
import { Logo } from "./Logo";

export function HomeHeader() {
  return (
    <header className="px-5 pt-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="font-display text-wordmark">NamGo</span>
        </div>
        <div className="flex gap-2">
          {/* Only English and Namangan exist so far; the menus say so instead of doing nothing */}
          <HeaderMenu
            id="language-menu"
            label="Language: English"
            icon={<LanguageIcon />}
            title="Language"
            options={[
              { label: "English", selected: true },
              { label: "Oʻzbekcha", soon: true },
              { label: "Русский", soon: true },
            ]}
          />
          <HeaderMenu
            id="city-menu"
            label="City: Namangan"
            icon={<PinIcon width={18} height={18} />}
            title="City"
            options={[{ label: "Namangan", selected: true }]}
          />
        </div>
      </div>
      <h1 className="mt-4 font-display text-form-title">What’s on in Namangan</h1>
    </header>
  );
}
