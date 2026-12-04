import { PinIcon } from "@/components/icons";
import { Logo } from "./Logo";

export function HomeHeader() {
  return (
    <header className="px-5 pt-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="font-display text-wordmark">NamGo</span>
        </div>
        {/* Plain text, not a button: Namangan is the only city for now */}
        <p className="flex h-11 items-center gap-1.5 rounded-pill border-[1.5px] border-ink px-3.5 text-button-md">
          <PinIcon />
          Namangan
        </p>
      </div>
      <p className="mt-5.5 text-eyebrow uppercase text-ink-muted">The City of Flowers</p>
      <h1 className="mt-1.5 font-display text-heading-1">
        What’s on in
        <br />
        Namangan
      </h1>
    </header>
  );
}
