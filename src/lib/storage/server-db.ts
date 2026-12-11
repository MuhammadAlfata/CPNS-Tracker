import fs from "fs/promises";
import path from "path";
import type {
  AppDatabase,
  ExamProfile,
  MistakeRecord,
  PomodoroLog,
  PracticeSession,
  ReviewScheduleItem,
  StudyNote,
  StudyTask,
  Topic,
  TryoutSession,
  UserSettings,
} from "@/types/domain";
import { createEmptyDatabase } from "@/lib/seed";
import { getMongoDb, isMongoConfigured } from "@/lib/storage/mongodb";

const DATA_DIR = path.join(process.cwd(), "data");

export type StorageBackend = "mongodb" | "local-json";

export function getStorageBackend(): StorageBackend {
  return isMongoConfigured() ? "mongodb" : "local-json";
}

interface WorkspaceMetaDoc {
  _id: string;
  userId: string;
  schemaVersion: number;
  analyticsVersion: string;
  examProfiles: ExamProfile[];
  settings: UserSettings;
  updatedAt: string;
}

function stripMongoFields<T extends { _id?: unknown; userId?: unknown }>(doc: T): Omit<T, "_id" | "userId"> {
  const copy = { ...doc };
  delete copy._id;
  delete copy.userId;
  return copy;
}

async function readFromMongo(userId: string): Promise<AppDatabase> {
  const db = await getMongoDb();
  const meta = await db
    .collection<WorkspaceMetaDoc>("workspace_meta")
    .findOne({ _id: userId });

  if (!meta) {
    const initial = createEmptyDatabase();
    await writeToMongo(userId, initial);
    return initial;
  }

  const [
    topics,
    practiceSessions,
    pomodoroLogs,
    tryoutSessions,
    mistakes,
    studyTasks,
    reviewSchedule,
    notes,
  ] = await Promise.all([
    db.collection<Topic>("topics").find({ userId }).toArray(),
    db.collection<PracticeSession>("practice_sessions").find({ userId }).sort({ date: -1 }).toArray(),
    db.collection<PomodoroLog>("pomodoro_logs").find({ userId }).sort({ date: -1 }).toArray(),
    db.collection<TryoutSession>("tryout_sessions").find({ userId }).sort({ date: -1 }).toArray(),
    db.collection<MistakeRecord>("mistakes").find({ userId }).sort({ date: -1 }).toArray(),
    db.collection<StudyTask>("study_tasks").find({ userId }).toArray(),
    db.collection<ReviewScheduleItem>("review_schedule").find({ userId }).toArray(),
    db.collection<StudyNote>("notes").find({ userId }).sort({ updatedAt: -1 }).toArray(),
  ]);

  return {
    schemaVersion: meta.schemaVersion,
    analyticsVersion: meta.analyticsVersion,
    examProfiles: meta.examProfiles,
    settings: meta.settings,
    topics: topics.map((d) => stripMongoFields(d as Topic & { _id?: unknown; userId?: unknown })),
    practiceSessions: practiceSessions.map((d) =>
      stripMongoFields(d as PracticeSession & { _id?: unknown; userId?: unknown })
    ),
    pomodoroLogs: pomodoroLogs.map((d) =>
      stripMongoFields(d as PomodoroLog & { _id?: unknown; userId?: unknown })
    ),
    tryoutSessions: tryoutSessions.map((d) =>
      stripMongoFields(d as TryoutSession & { _id?: unknown; userId?: unknown })
    ),
    mistakes: mistakes.map((d) =>
      stripMongoFields(d as MistakeRecord & { _id?: unknown; userId?: unknown })
    ),
    studyTasks: studyTasks.map((d) =>
      stripMongoFields(d as StudyTask & { _id?: unknown; userId?: unknown })
    ),
    reviewSchedule: reviewSchedule.map((d) =>
      stripMongoFields(d as ReviewScheduleItem & { _id?: unknown; userId?: unknown })
    ),
    notes: notes.map((d) =>
      stripMongoFields(d as StudyNote & { _id?: unknown; userId?: unknown })
    ),
  };
}

async function replaceUserCollection<T extends { id: string }>(
  db: Awaited<ReturnType<typeof getMongoDb>>,
  name: string,
  userId: string,
  items: T[]
) {
  const col = db.collection(name);
  await col.deleteMany({ userId });
  if (items.length > 0) {
    await col.insertMany(
      items.map((item) => ({
        ...item,
        userId,
        _id: `${userId}:${item.id}`,
      })) as never[]
    );
  }
}

async function writeToMongo(userId: string, data: AppDatabase): Promise<void> {
  const db = await getMongoDb();
  await db.collection<WorkspaceMetaDoc>("workspace_meta").updateOne(
    { _id: userId },
    {
      $set: {
        userId,
        schemaVersion: data.schemaVersion,
        analyticsVersion: data.analyticsVersion,
        examProfiles: data.examProfiles,
        settings: data.settings,
        updatedAt: new Date().toISOString(),
      },
    },
    { upsert: true }
  );

  await Promise.all([
    replaceUserCollection(db, "topics", userId, data.topics),
    replaceUserCollection(db, "practice_sessions", userId, data.practiceSessions),
    replaceUserCollection(db, "pomodoro_logs", userId, data.pomodoroLogs),
    replaceUserCollection(db, "tryout_sessions", userId, data.tryoutSessions),
    replaceUserCollection(db, "mistakes", userId, data.mistakes),
    replaceUserCollection(db, "study_tasks", userId, data.studyTasks),
    replaceUserCollection(db, "review_schedule", userId, data.reviewSchedule),
    replaceUserCollection(db, "notes", userId, data.notes),
  ]);
}

function getLocalFilePath(userId: string): string {
  const safe = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  return path.join(DATA_DIR, `skd-lab-db-${safe}.json`);
}

async function readFromFile(userId: string): Promise<AppDatabase> {
  const filePath = getLocalFilePath(userId);
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw) as AppDatabase;
    if (!parsed || !Array.isArray(parsed.topics)) {
      return createEmptyDatabase();
    }
    return parsed;
  } catch {
    const initial = createEmptyDatabase();
    await writeToFile(userId, initial);
    return initial;
  }
}

async function writeToFile(userId: string, db: AppDatabase): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const filePath = getLocalFilePath(userId);
  const tmpFile = `${filePath}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), "utf-8");
  await fs.rename(tmpFile, filePath);
}

export async function readDatabase(userId: string): Promise<AppDatabase> {
  if (isMongoConfigured()) {
    return readFromMongo(userId);
  }
  return readFromFile(userId);
}

export async function writeDatabase(userId: string, db: AppDatabase): Promise<void> {
  if (isMongoConfigured()) {
    await writeToMongo(userId, db);
    return;
  }
  await writeToFile(userId, db);
}
