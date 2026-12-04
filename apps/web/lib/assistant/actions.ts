"use server";

import type { AssistantReply } from "@namgo/shared";
import { getT } from "@/lib/i18n/server";
import { respond } from "./responder";

const MAX_LENGTH = 500;

// The one seam the chat talks to: later this forwards to the API's POST /assistant, and the screen stays as is
export async function askGuide(text: unknown, withPhoto: unknown): Promise<AssistantReply> {
  const t = await getT();
  const message = typeof text === "string" ? text.slice(0, MAX_LENGTH) : "";
  return respond(message, withPhoto === true, t.guide);
}
