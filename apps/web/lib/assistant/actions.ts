"use server";

import type { AssistantReply, GuideAttachment, GuideTurn } from "@namgo/shared";
import { askAssistant } from "@/lib/api";
import { getT } from "@/lib/i18n/server";

const MAX_LENGTH = 500;

// The one seam the chat talks to
export async function askGuide(
  text: unknown,
  history: unknown,
  attachment?: unknown,
): Promise<AssistantReply> {
  const message = typeof text === "string" ? text.trim().slice(0, MAX_LENGTH) : "";
  const t = await getT();
  // The composer never sends an empty message; this only guards hand-made calls
  if (!message && !attachment) return { text: t.guide.unavailable };

  try {
    // The API checks history and the attachment, so they are passed on as sent
    return await askAssistant({
      message,
      history: history as GuideTurn[],
      attachment: attachment as GuideAttachment | undefined,
    });
  } catch (error) {
    console.error("Guide API failed", error);
    return { text: t.guide.unavailable };
  }
}
