import crypto from "crypto";
import { cookies } from "next/headers";
import { getMongoDb, isMongoConfigured } from "@/lib/storage/mongodb";
import fs from "fs/promises";
import path from "path";

export const SESSION_COOKIE_NAME = "skd_lab_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

interface StoredUser extends AuthUser {
  passwordHash: string;
}

interface StoredSession {
  tokenHash: string;
  userId: string;
  expiresAt: string;
  createdAt: string;
}

interface LocalAuthFile {
  users: StoredUser[];
  sessions: StoredSession[];
}

const LOCAL_AUTH_FILE = path.join(process.cwd(), "data", "skd-lab-auth.json");

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

async function readLocalAuth(): Promise<LocalAuthFile> {
  try {
    const raw = await fs.readFile(LOCAL_AUTH_FILE, "utf-8");
    return JSON.parse(raw) as LocalAuthFile;
  } catch {
    return { users: [], sessions: [] };
  }
}

async function writeLocalAuth(data: LocalAuthFile): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_AUTH_FILE), { recursive: true });
  await fs.writeFile(LOCAL_AUTH_FILE, JSON.stringify(data, null, 2), "utf-8");
}

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  const normalized = email.trim().toLowerCase();
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const doc = await db.collection<StoredUser>("users").findOne({ email: normalized });
    if (!doc) return null;
    return {
      id: doc.id,
      name: doc.name,
      email: doc.email,
      passwordHash: doc.passwordHash,
      createdAt: doc.createdAt,
    };
  }
  const local = await readLocalAuth();
  return local.users.find((u) => u.email === normalized) ?? null;
}

export async function findUserById(userId: string): Promise<AuthUser | null> {
  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const doc = await db.collection<StoredUser>("users").findOne({ id: userId });
    if (!doc) return null;
    return { id: doc.id, name: doc.name, email: doc.email, createdAt: doc.createdAt };
  }
  const local = await readLocalAuth();
  const u = local.users.find((x) => x.id === userId);
  return u ? { id: u.id, name: u.name, email: u.email, createdAt: u.createdAt } : null;
}

export async function createUser(params: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthUser> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const existing = await findUserByEmail(normalizedEmail);
  if (existing) {
    throw new Error("EMAIL_EXISTS");
  }

  const user: StoredUser = {
    id: `usr-${crypto.randomUUID()}`,
    name: params.name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(params.password),
    createdAt: new Date().toISOString(),
  };

  if (isMongoConfigured()) {
    const db = await getMongoDb();
    await db.collection("users").createIndex({ email: 1 }, { unique: true });
    await db.collection("users").insertOne({ ...user, _id: user.id } as never);
  } else {
    const local = await readLocalAuth();
    local.users.push(user);
    await writeLocalAuth(local);
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export async function createSessionForUser(userId: string): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

  const session: StoredSession = {
    tokenHash,
    userId,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };

  if (isMongoConfigured()) {
    const db = await getMongoDb();
    await db.collection("auth_sessions").insertOne({ ...session, _id: tokenHash } as never);
  } else {
    const local = await readLocalAuth();
    local.sessions.push(session);
    await writeLocalAuth(local);
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.FORCE_HTTPS === "true",
    path: "/",
    expires: expiresAt,
  });

  return rawToken;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  let session: StoredSession | null = null;

  if (isMongoConfigured()) {
    const db = await getMongoDb();
    const doc = await db
      .collection<StoredSession>("auth_sessions")
      .findOne({ tokenHash });
    if (doc) session = doc;
  } else {
    const local = await readLocalAuth();
    session = local.sessions.find((s) => s.tokenHash === tokenHash) ?? null;
  }

  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    await deleteCurrentSession();
    return null;
  }

  return findUserById(session.userId);
}

export async function deleteCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    if (isMongoConfigured()) {
      const db = await getMongoDb();
      await db.collection("auth_sessions").deleteOne({ tokenHash });
    } else {
      const local = await readLocalAuth();
      local.sessions = local.sessions.filter((s) => s.tokenHash !== tokenHash);
      await writeLocalAuth(local);
    }
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}
