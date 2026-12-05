import type { ReactNode } from "react";
import { UndoToast } from "@/components/trip/UndoToast";

// Pushed screens: full height, no tab bar, each brings its own back link
export default function ScreensLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <main className="pb-10">{children}</main>
      <UndoToast offset="bottom-6" />
    </>
  );
}
