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
    { role: "system", content: "Reply in Uzbek." },
  ]);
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
