import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { createApp } from "../src/app.ts";
import { client } from "../src/db.ts";

const db = client.db("namgo_test");
const app = createApp(db);

beforeEach(() => db.dropDatabase());
after(() => client.close());

test("GET /health reports ok when the database answers", async () => {
  const res = await app.request("/health");

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: "ok" });
});

test("GET /places returns places sorted by name, without database ids", async () => {
  await db.collection("places").insertMany([
    { slug: "b", name: "Babur Park", description: "Park" },
    { slug: "a", name: "Afsona", description: "Valley" },
  ]);

  const res = await app.request("/places");

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), [
    { slug: "a", name: "Afsona", description: "Valley" },
    { slug: "b", name: "Babur Park", description: "Park" },
  ]);
});
