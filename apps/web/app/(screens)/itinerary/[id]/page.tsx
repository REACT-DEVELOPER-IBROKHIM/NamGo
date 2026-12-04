import type { Metadata } from "next";
import { BackLink } from "@/components/BackLink";
import { ScreenStub } from "@/components/ScreenStub";

export const metadata: Metadata = { title: "Your itinerary" };

export default function ItineraryPage() {
  return (
    <>
      <header className="px-5 pt-5">
        <BackLink href="/trip" />
      </header>
      <ScreenStub title="Your itinerary">
        Day-by-day plan with events, meals, sights and parking.
      </ScreenStub>
    </>
  );
}
