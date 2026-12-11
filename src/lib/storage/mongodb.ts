import { MongoClient, type Db } from "mongodb";

declare global {
  // eslint-disable-next-line no-var
  var __skdLabMongoClientPromise: Promise<MongoClient> | undefined;
}

export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
}

export async function getMongoDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("MONGODB_URI belum diatur di environment variable.");
  }

  if (!globalThis.__skdLabMongoClientPromise) {
    const client = new MongoClient(uri);
    globalThis.__skdLabMongoClientPromise = client.connect();
  }

  const client = await globalThis.__skdLabMongoClientPromise;
  const dbName = process.env.MONGODB_DB?.trim() || "skd_lab";
  return client.db(dbName);
}

