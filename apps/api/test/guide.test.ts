import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import type Anthropic from "@anthropic-ai/sdk";
import { client } from "../src/db.ts";
import { claudeGuide, type GuideClient } from "../src/guide.ts";
import { loadGuideTools } from "../src/guide-tools.ts";
import { contacts, prices } from "../src/seed-guide.ts";

// Its own database: test files run in parallel, and app.test.ts drops namgo_test
const db = client.db("namgo_test_guide");

beforeEach(async () => {
  await db.dropDatabase();
  await db.collection("prices").insertMany(prices.map((doc) => ({ ...doc })));
  await db.collection("contacts").insertMany(contacts.map((doc) => ({ ...doc })));
});
after(() => client.close());

type Reply = { stop_reason: string; content: unknown[] };

/** A fake model that answers with the scripted replies in order and records each request */
function scripted(...replies: Reply[]) {
  const requests: Anthropic.MessageCreateParams[] = [];
  const fake = {
    messages: {
      create: async (params: Anthropic.MessageCreateParams) => {
        // Copied, because the guide keeps appending to the same array
        requests.push({ ...params, messages: [...params.messages] });
        const reply = replies.shift();
        if (!reply) throw new Error("No scripted reply left");
        return reply;
      },
    },
  };
  return { client: fake as unknown as GuideClient, requests };
}

const toolCall = (name: string, input: object): Reply => ({
  stop_reason: "tool_use",
  content: [{ type: "tool_use", id: `call_${name}`, name, input }],
});
const answer = (text: string): Reply => ({
  stop_reason: "end_turn",
  content: [{ type: "text", text }],
});

const enumOf = (tool: Anthropic.Tool | undefined) =>
  (Object.values(tool?.input_schema.properties ?? {})[0] as { enum: string[] }).enum;

test("tools offer only the routes and products in the database", async () => {
  const { tools } = await loadGuideTools(db, "en");
  const byName = (name: string) => tools.find((t) => t.name === name);

  assert.ok(enumOf(byName("get_fare_range")).includes("tashkent"));
  assert.ok(enumOf(byName("get_price_range")).includes("plov"));
  assert.deepEqual(enumOf(byName("get_contacts")), ["emergency", "report"]);

  await db.collection("prices").deleteMany({});
  const { tools: withoutPrices } = await loadGuideTools(db, "en");
  assert.deepEqual(
    withoutPrices.map((t) => t.name),
    ["get_contacts"],
  );
});

test("a fare lookup builds the price card in the reply language", async () => {
  const { run } = await loadGuideTools(db, "uz");

  const outcome = await run("get_fare_range", { route: "tashkent" });

  assert.deepEqual(outcome.card, {
    kind: "price",
    title: "Toshkent → Namangan, yoʻlovchi taksi",
    min: 120_000,
    max: 180_000,
    unit: "bir oʻrin",
    tips: [
      "Narxni yoʻlga chiqishdan oldin kelishib oling.",
      "Yoʻlovchi taksi har bir oʻrin uchun haq oladi; toʻrttala oʻrinni olsangiz, mashina faqat sizniki boʻladi.",
    ],
    source: "demo",
  });
  assert.equal(JSON.parse(outcome.content).min, 120_000);
});

test("every tool asks which language to show its card in", async () => {
  const { tools } = await loadGuideTools(db, "uz");

  for (const t of tools) {
    const properties = t.input_schema.properties as Record<string, { enum?: string[] }>;
    const language = properties.language;
    assert.deepEqual(language?.enum, ["en", "uz", "ru"], t.name);
    assert.ok(t.input_schema.required?.includes("language"), t.name);
  }
});

test("the card follows the visitor's language, not the app's", async () => {
  const { run } = await loadGuideTools(db, "uz");

  const fare = await run("get_fare_range", { route: "tashkent", language: "en" });
  assert.equal(fare.card?.title, "Tashkent → Namangan, shared taxi");
  assert.equal(
    fare.card?.kind === "price" && fare.card.tips[0],
    "Agree on the price before the ride starts.",
  );

  const contacts = await run("get_contacts", { topic: "emergency", language: "ru" });
  assert.equal(contacts.card?.title, "Куда обратиться");
});

test("an unknown card language falls back to the app's", async () => {
  const { run } = await loadGuideTools(db, "uz");

  const outcome = await run("get_fare_range", { route: "tashkent", language: "de" });

  assert.equal(outcome.card?.title, "Toshkent → Namangan, yoʻlovchi taksi");
});

test("an unknown value is an error for the model and makes no card", async () => {
  const { run } = await loadGuideTools(db, "en");

  for (const [name, input] of [
    ["get_fare_range", { route: "samarkand" }],
    ["get_price_range", { item: "tashkent" }],
    ["get_contacts", { topic: "weather" }],
    ["delete_everything", {}],
  ] as const) {
    const outcome = await run(name, input);
    assert.equal(outcome.isError, true, name);
    assert.equal(outcome.card, undefined, name);
  }
});

test("emergency contacts come in rank order, 112 first", async () => {
  const { run } = await loadGuideTools(db, "en");

  const { card } = await run("get_contacts", { topic: "emergency" });

  assert.equal(card?.kind, "contacts");
  assert.deepEqual(card?.kind === "contacts" && card.contacts.map((c) => c.phone), [
    "112",
    "102",
    "103",
    "101",
  ]);
});

test("the guide looks a fare up and replies with its text and card", async () => {
  const model = scripted(
    toolCall("get_fare_range", { route: "tashkent" }),
    answer("Usually 120,000–180,000 so'm a seat (a demo estimate)."),
  );
  const ask = claudeGuide(db, { client: model.client });

  const reply = await ask({ message: "Taxi from Tashkent?", history: [] }, "en");

  assert.equal(reply.text, "Usually 120,000–180,000 so'm a seat (a demo estimate).");
  assert.equal(reply.card?.kind, "price");
  assert.equal(reply.card?.title, "Tashkent → Namangan, shared taxi");

  // The second request carries the lookup's result, answered by its call id
  const last = model.requests[1]?.messages.at(-1);
  assert.deepEqual(
    Array.isArray(last?.content) &&
      last.content.map((b) => b.type === "tool_result" && b.tool_use_id),
    ["call_get_fare_range"],
  );
});

test("the guide sends history first, then the message, then the reply language", async () => {
  const model = scripted(answer("Salom!"));
  const ask = claudeGuide(db, { client: model.client });

  const reply = await ask(
    {
      message: "Salom",
      history: [
        { role: "guide", text: "Left over from a trimmed chat" },
        { role: "user", text: "Hi" },
        { role: "guide", text: "Hello!" },
      ],
    },
    "uz",
  );

  assert.deepEqual(reply, { text: "Salom!" });
  assert.deepEqual(model.requests[0]?.messages, [
    { role: "user", content: "Hi" },
    { role: "assistant", content: "Hello!" },
    { role: "user", content: "Salom" },
    {
      role: "system",
      content:
        "Reply in the language the visitor writes in, even if the app doesn't offer it. If they haven't written any words yet, reply in Uzbek, the app's language.",
    },
  ]);
});

const photo = { kind: "image", mediaType: "image/jpeg", data: "QUJD" } as const;
const ticket = {
  kind: "pdf",
  mediaType: "application/pdf",
  data: "QUJD",
  name: "ticket.pdf",
} as const;

/** The content of the new user turn: the one right before the reply-language note */
async function sentContent(request: Parameters<ReturnType<typeof claudeGuide>>[0]) {
  const model = scripted(answer("Looks like plov."));
  await claudeGuide(db, { client: model.client })(request, "en");
  const messages = model.requests[0]?.messages ?? [];
  return { current: messages.at(-2)?.content, earlier: messages.slice(0, -2) };
}

const imageBlock = {
  type: "image",
  source: { type: "base64", media_type: "image/jpeg", data: "QUJD" },
  cache_control: { type: "ephemeral" },
};

test("a photo goes to Claude as an image block before the text", async () => {
  const { current } = await sentContent({ message: "How much?", history: [], attachment: photo });

  assert.deepEqual(current, [imageBlock, { type: "text", text: "How much?" }]);
});

test("a photo alone is sent without an empty text block", async () => {
  const { current } = await sentContent({ message: "", history: [], attachment: photo });

  assert.deepEqual(current, [imageBlock]);
});

test("a PDF goes as a document block with its name as title", async () => {
  const { current } = await sentContent({
    message: "Is this right?",
    history: [],
    attachment: ticket,
  });

  assert.deepEqual(current, [
    {
      type: "document",
      source: { type: "base64", media_type: "application/pdf", data: "QUJD" },
      title: "ticket.pdf",
      cache_control: { type: "ephemeral" },
    },
    { type: "text", text: "Is this right?" },
  ]);
});

test("the attachment is cached, so a lookup round doesn't pay for it again", async () => {
  const model = scripted(toolCall("get_price_range", { product: "plov" }), answer("Plov."));
  await claudeGuide(db, { client: model.client })(
    { message: "", history: [], attachment: photo },
    "en",
  );

  const first = model.requests[0]?.messages.at(-2)?.content;
  assert.deepEqual((first as { cache_control?: unknown }[])[0]?.cache_control, {
    type: "ephemeral",
  });
});

test("history turns stay plain text when a photo is sent", async () => {
  const { earlier } = await sentContent({
    message: "And this?",
    history: [
      { role: "user", text: "(sent a photo)" },
      { role: "guide", text: "That's plov." },
    ],
    attachment: photo,
  });

  assert.equal(earlier.length, 2);
  for (const m of earlier) assert.equal(typeof m.content, "string");
});

test("the guide fails on a refusal, an empty answer or endless lookups", async () => {
  const call = () => toolCall("get_contacts", { topic: "report" });
  for (const replies of [
    [{ stop_reason: "refusal", content: [] }],
    [answer("  ")],
    [call(), call(), call()],
  ]) {
    const ask = claudeGuide(db, { client: scripted(...replies).client });
    await assert.rejects(ask({ message: "Hi", history: [] }, "en"));
  }
});
