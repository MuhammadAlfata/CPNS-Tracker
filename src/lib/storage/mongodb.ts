import { MongoClient, type Db } from "mongodb";

declare global {
  // eslint-disable-next-line no-var
  var __skdLabMongoClientPromise: Promise<MongoClient> | undefined;
}

function getCleanMongoUri(): string | null {
  const raw = process.env.MONGODB_URI?.trim();
  if (!raw) return null;
  const cleaned = raw.replace(/^["']|["']$/g, "").trim();
  return cleaned.length > 0 ? cleaned : null;
}

export function isMongoConfigured(): boolean {
  return Boolean(getCleanMongoUri());
}

export async function getMongoDb(): Promise<Db> {
  const uri = getCleanMongoUri();
  if (!uri) {
    throw new Error("MONGODB_URI belum diatur di environment variable.");
  }

  if (!globalThis.__skdLabMongoClientPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    globalThis.__skdLabMongoClientPromise = client.connect().catch((err) => {
      globalThis.__skdLabMongoClientPromise = undefined;
      throw err;
    });
  }

  const client = await globalThis.__skdLabMongoClientPromise;
  const dbName = process.env.MONGODB_DB?.trim().replace(/^["']|["']$/g, "") || "skd_lab";
  return client.db(dbName);
}
