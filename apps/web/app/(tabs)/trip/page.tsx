import type { Metadata } from "next";
import { ScreenStub } from "@/components/ScreenStub";

export const metadata: Metadata = { title: "My trip" };

export default function TripPage() {
  return <ScreenStub title="My trip">Your saved plan will show up here.</ScreenStub>;
}
