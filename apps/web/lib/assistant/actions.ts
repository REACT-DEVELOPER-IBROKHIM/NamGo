"use server";

import type { AssistantReply, GuideTurn } from "@namgo/shared";
import { askAssistant } from "@/lib/api";
import { getT } from "@/lib/i18n/server";

const MAX_LENGTH = 500;

// The one seam the chat talks to. The guide can't read photos yet, so a photo alone gets a nudge to describe it
export async function askGuide(text: unknown, history: unknown): Promise<AssistantReply> {
  const message = typeof text === "string" ? text.trim().slice(0, MAX_LENGTH) : "";
  const t = await getT();
  if (!message) return { text: t.guide.photoSoon };

  try {
    // The API checks history's shape and trims it, so it is passed on as sent
    return await askAssistant({ message, history: history as GuideTurn[] });
  } catch (error) {
    console.error("Guide API failed", error);
    return { text: t.guide.unavailable };
  }
}
