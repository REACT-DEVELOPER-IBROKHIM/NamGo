import { MongoClient } from "mongodb";

// Connects on first use. Fails before Lambda's 10s timeout so the real error reaches the logs.
export const client = new MongoClient(process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017", {
  serverSelectionTimeoutMS: 5000,
});

export const db = client.db("namgo");
