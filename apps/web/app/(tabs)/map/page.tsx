import type { Metadata } from "next";
import { ScreenStub } from "@/components/ScreenStub";

export const metadata: Metadata = { title: "Map" };

export default function MapPage() {
  return (
    <ScreenStub title="City map">
      Festival venues, landmarks, food, stays and parking on one map.
    </ScreenStub>
  );
}
