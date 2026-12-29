import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatDateShort(iso: string | null): string {
  if (!iso) return "Belum ada";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatTimeShort(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export function formatSeconds(sec: number | null): string {
  if (sec === null || Number.isNaN(sec)) return "Tidak tercatat";
  if (sec < 60) return `${Math.round(sec)}d`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return s === 0 ? `${m}m` : `${m}m ${s}d`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function isSafeHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function toLocalDateInput(input?: Date | string): string {
  const d = input ? new Date(input) : new Date();
  if (Number.isNaN(d.getTime())) return toLocalDateInput(new Date());
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function toLocalDateTimeInput(input?: Date | string): string {
  const d = input ? new Date(input) : new Date();
  if (Number.isNaN(d.getTime())) return toLocalDateTimeInput(new Date());
  const datePart = toLocalDateInput(d);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${datePart}T${hh}:${mm}`;
}

export function groupTopicsByCategory<T extends { category: string; name: string }>(
  topics: T[]
): { category: string; items: T[] }[] {
  const map = new Map<string, { category: string; items: T[] }>();
  for (const t of topics) {
    const label = t.category.trim() || "Lainnya";
    const key = label.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.items.push(t);
    } else {
      map.set(key, { category: label, items: [t] });
    }
  }
  return Array.from(map.values())
    .sort((a, b) => a.category.localeCompare(b.category, "id"))
    .map((group) => ({
      category: group.category,
      items: [...group.items].sort((a, b) => a.name.localeCompare(b.name, "id")),
    }));
}

export const MIXED_TOPIC_IDS = {
  TWK: "__mixed_TWK__",
  TIU: "__mixed_TIU__",
  TKP: "__mixed_TKP__",
} as const;

export function isMixedTopicId(topicId: string | null | undefined): boolean {
  if (!topicId) return false;
  return (
    topicId === MIXED_TOPIC_IDS.TWK ||
    topicId === MIXED_TOPIC_IDS.TIU ||
    topicId === MIXED_TOPIC_IDS.TKP
  );
}

export function getTopicDisplayName(
  topicId: string,
  topicMap: Map<string, { name: string }>,
  section?: "TWK" | "TIU" | "TKP"
): string {
  if (topicId === MIXED_TOPIC_IDS.TWK) return "Campuran / Random (TWK)";
  if (topicId === MIXED_TOPIC_IDS.TIU) return "Campuran / Random (TIU)";
  if (topicId === MIXED_TOPIC_IDS.TKP) return "Campuran / Random (TKP)";
  const found = topicMap.get(topicId);
  if (found) return found.name;
  if (isMixedTopicId(topicId) && section) return `Campuran / Random (${section})`;
  return topicId;
}
