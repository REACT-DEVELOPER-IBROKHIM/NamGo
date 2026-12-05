"use server";

import type { ArrangeRequest, SharedTripRequest, Trip } from "@namgo/shared";
import { arrangeTrip, shareTrip } from "@/lib/api";
import type { Locale } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";

export type ArrangeResult = { ok: true; trip: Trip; locale: Locale } | { ok: false };

// The API checks the request, so it is passed on as sent
export async function arrangeTripAction(request: ArrangeRequest): Promise<ArrangeResult> {
  try {
    // Read first: the trip's text is in the language that was asked for
    const locale = await getLocale();
    return { ok: true, trip: await arrangeTrip(request), locale };
  } catch (error) {
    console.error("Arrange trip failed", error);
    return { ok: false };
  }
}

export async function shareTripAction(
  request: SharedTripRequest,
): Promise<{ ok: true; id: string } | { ok: false }> {
  try {
    const { id } = await shareTrip(request);
    return { ok: true, id };
  } catch (error) {
    console.error("Share trip failed", error);
    return { ok: false };
  }
}
