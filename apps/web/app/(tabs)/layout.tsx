import type { ReactNode } from "react";
import { TabBar } from "@/components/TabBar";
import { UndoToast } from "@/components/trip/UndoToast";

// Top-level screens share the floating tab bar; pushed screens (event, plan, itinerary) live outside this group
export default function TabsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* Bottom padding keeps content clear of the floating bar */}
      <main className="pb-32">{children}</main>
      <UndoToast offset="bottom-28" />
      <TabBar />
    </>
  );
}
