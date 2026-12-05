import Anthropic from "@anthropic-ai/sdk";
import type {
  AssistantCard,
  AssistantReply,
  AssistantRequest,
  GuideAttachment,
  GuideTurn,
  Locale,
} from "@namgo/shared";
import type { Db } from "mongodb";
import { loadGuideTools } from "./guide-tools.ts";

/** A checked request: history is always present, attachment only when sent */
export type GuideRequest = Required<Omit<AssistantRequest, "attachment">> &
  Pick<AssistantRequest, "attachment">;

export type AskGuide = (request: GuideRequest, locale: Locale) => Promise<AssistantReply>;

/** The part of the SDK client the guide uses, so tests can script the model */
export type GuideClient = Pick<Anthropic, "messages">;

// A lookup, maybe a second one, then the answer. More means something is looping
const MAX_ROUNDS = 3;

const toMessage = ({ role, text }: GuideTurn): Anthropic.MessageParam => ({
  role: role === "guide" ? "assistant" : "user",
  content: text,
});

// The model needs a user turn first; trimming old turns can leave a guide reply at the front
const fromFirstUserTurn = (history: GuideTurn[]) => {
  const start = history.findIndex((turn) => turn.role === "user");
  return start === -1 ? [] : history.slice(start);
};

// Cached, so each tool round reads the file at a tenth of the price instead of paying for it again
const CACHED = { cache_control: { type: "ephemeral" } } as const;

const toBlock = (attachment: GuideAttachment): Anthropic.ContentBlockParam => {
  const { data } = attachment;
  return attachment.kind === "image"
    ? { type: "image", source: { type: "base64", media_type: "image/jpeg", data }, ...CACHED }
    : {
        type: "document",
        source: { type: "base64", media_type: "application/pdf", data },
        title: attachment.name,
        ...CACHED,
      };
};

// File first, then the question: Claude reads images and documents best that way.
// Only the new turn carries the file; earlier turns are text, so cost doesn't grow per turn
const toContent = (
  message: string,
  attachment?: GuideAttachment,
): Anthropic.MessageParam["content"] => {
  if (!attachment) return message;
  return message ? [toBlock(attachment), { type: "text", text: message }] : [toBlock(attachment)];
};

const LANGUAGES: Record<Locale, string> = { en: "English", uz: "Uzbek", ru: "Russian" };

// Kept byte-for-byte stable so it caches once tools and price data make it long
const SYSTEM = `You are NamGo's Guide, a warm local helper for visitors to Namangan, Uzbekistan. You help with fair prices (taxi fares, market goods), with reporting a problem, and with getting help in an emergency.

Use your tools for every price, fare and contact. Only state numbers, organizations and phone numbers that a tool returned in this conversation. The visitor is in Namangan or on the way there, so "a taxi from Tashkent" means Tashkent to Namangan: look it up. Ask which route or product they mean only when none of your tool's options fits. If no tool covers what they ask, say you don't know that one yet; never guess.
If they send a photo of goods or food, name what it is and look up its price; if you can't tell what it is, say so and ask. If they send a document, use what it says to help.
The app shows what a tool returned as a card under your reply, so don't repeat every number: give the range briefly and add one useful tip. Results with source "demo" are estimates: say so.
If a message sounds like an emergency, call get_contacts with topic "emergency" first, and tell them to call 112 right away.

Reply in two or three short sentences of plain text, no markdown.`;

export function claudeGuide(db: Db, options: { client?: GuideClient } = {}): AskGuide {
  // Created on first use, so a missing key fails a request instead of the cold start
  let client = options.client;

  return async ({ message, history, attachment }, locale) => {
    client ??= new Anthropic({ apiKey: process.env.AI_PROVIDER_KEY });
    const { tools, run } = await loadGuideTools(db, locale);
    const messages: Anthropic.MessageParam[] = [
      ...fromFirstUserTurn(history).map(toMessage),
      { role: "user", content: toContent(message, attachment) },
      // The visitor's own language wins; the app language covers a photo with no words
      {
        role: "system",
        content: `Reply in the language the visitor writes in, even if the app doesn't offer it. If they haven't written any words yet, reply in ${LANGUAGES[locale]}, the app's language.`,
      },
    ];
    let card: AssistantCard | undefined;

    for (let round = 0; round < MAX_ROUNDS; round++) {
      const response = await client.messages.create({
        // Cheap while building; Opus 5.5 answers better if the budget allows
        model: "claude-haiku-5-5",
        max_tokens: 2048,
        // Chat replies are short; low effort keeps them fast
        output_config: { effort: "low" },
        system: SYSTEM,
        tools,
        messages,
      });

      if (response.stop_reason !== "tool_use") {
        const text = response.content
          .flatMap((block) => (block.type === "text" ? [block.text] : []))
          .join("")
          .trim();
        // A refusal, a cut-off answer or an empty one goes to the web app's fallback
        if (response.stop_reason !== "end_turn" || !text) {
          throw new Error(`Guide gave no answer (stop_reason: ${response.stop_reason})`);
        }
        return card ? { text, card } : { text };
      }

      // The full content goes back, thinking blocks included, as the API expects
      messages.push({ role: "assistant", content: response.content });
      const calls = response.content.filter((block) => block.type === "tool_use");
      for (const call of calls) console.info("Guide tool", call.name, JSON.stringify(call.input));
      const outcomes = await Promise.all(calls.map((call) => run(call.name, call.input)));
      // All results in one message; the last lookup that made a card is the one shown
      messages.push({
        role: "user",
        content: calls.map((call, i) => ({
          type: "tool_result" as const,
          tool_use_id: call.id,
          content: outcomes[i]?.content ?? "",
          is_error: outcomes[i]?.isError,
        })),
      });
      card = outcomes.findLast((outcome) => outcome.card)?.card ?? card;
    }

    throw new Error(`Guide was still calling tools after ${MAX_ROUNDS} rounds`);
  };
}
