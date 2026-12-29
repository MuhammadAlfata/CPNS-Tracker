"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  PillTabs,
  SectionTag,
} from "@/components/ui/Primitives";
import { QuestionSetIdInput, type QuestionSetSuggestion } from "@/components/ui/QuestionSetIdInput";
import {
  ERROR_CATEGORY_LABELS,
  type DifficultyLevel,
  type ErrorCategory,
  type PracticeMode,
  type PracticeSession,
  type QuestionFamiliarity,
  type SectionCode,
} from "@/types/domain";
import { manualPracticeSchema } from "@/lib/validation";
import { computeSessionAccuracy } from "@/lib/analytics/engine";
import {
  formatDateShort,
  formatSeconds,
  formatTimeShort,
  getTopicDisplayName,
  groupTopicsByCategory,
  isMixedTopicId,
  isSafeHttpUrl,
  MIXED_TOPIC_IDS,
  toLocalDateTimeInput,
  uid,
} from "@/lib/utils";

function PracticeLogContent() {
  const searchParams = useSearchParams();
  const { db, savePracticeSession, deletePracticeSession } = useApp();

  const [sectionFilter, setSectionFilter] = useState<"ALL" | SectionCode>("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [entryMode, setEntryMode] = useState<"QUICK" | "DETAILED">("QUICK");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form state
  const [date, setDate] = useState(() => toLocalDateTimeInput());
  const [section, setSection] = useState<SectionCode>("TIU");
  const [topicId, setTopicId] = useState("");
  const [totalQuestions, setTotalQuestions] = useState<string>("10");
  const [correctAnswers, setCorrectAnswers] = useState<string>("8");
  const [skippedQuestions, setSkippedQuestions] = useState<string>("0");
  const [earnedPoints, setEarnedPoints] = useState<string>("40");
  const [durationMin, setDurationMin] = useState<string>("");
  const [durationSec, setDurationSec] = useState<string>("");
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("MEDIUM");
  const [practiceMode, setPracticeMode] = useState<PracticeMode>("TIMED");
  const [familiarity, setFamiliarity] = useState<QuestionFamiliarity>("NEW");
  const [questionSetId, setQuestionSetId] = useState("");
  const [source, setSource] = useState("");
  const [confidenceLevel, setConfidenceLevel] = useState<string>("");
  const [errorCategories, setErrorCategories] = useState<ErrorCategory[]>([]);
  const [notes, setNotes] = useState("");
  const [isRetentionCheck, setIsRetentionCheck] = useState(false);
  const [retentionIntervalDays, setRetentionIntervalDays] = useState<string>("7");
  const [interveningPractice, setInterveningPractice] = useState(false);
  const [formErrors, setFormErrors] = useState<string[]>([]);

  const sectionTopics = useMemo(
    () => db.topics.filter((t) => !t.archived && t.section === section),
    [db.topics, section]
  );

  const groupedSectionTopics = useMemo(
    () => groupTopicsByCategory(sectionTopics),
    [sectionTopics]
  );

  const newParam = searchParams.get("new");
  const preTopicParam = searchParams.get("topic");
  const appliedPreTopicRef = useRef<string | null>(null);

  useEffect(() => {
    if (newParam === "1") {
      if (preTopicParam && appliedPreTopicRef.current !== preTopicParam) {
        const found = db.topics.find((t) => t.id === preTopicParam);
        if (found) {
          appliedPreTopicRef.current = preTopicParam;
          setSection(found.section);
          setTopicId(found.id);
        }
      }
      setDate(toLocalDateTimeInput());
      setModalOpen(true);
      return;
    }

    appliedPreTopicRef.current = null;
    setTopicId((prev) => {
      if (prev && isMixedTopicId(prev)) {
        return MIXED_TOPIC_IDS[section];
      }
      if (prev && db.topics.some((t) => !t.archived && t.id === prev && t.section === section)) {
        return prev;
      }
      return db.topics.find((t) => !t.archived && t.section === section)?.id ?? "";
    });
  }, [newParam, preTopicParam, db.topics, section]);

  const topicMap = useMemo(() => new Map(db.topics.map((t) => [t.id, t])), [db.topics]);

  const topicQuestionSetSuggestions = useMemo<QuestionSetSuggestion[]>(() => {
    if (!topicId) return [];
    const map = new Map<string, { value: string; count: number }>();
    for (const s of db.practiceSessions) {
      if (s.topicId !== topicId) continue;
      const trimmed = s.questionSetId.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { value: trimmed, count: 1 });
      }
    }
    return Array.from(map.values());
  }, [db.practiceSessions, topicId]);

  const sourceSuggestions = useMemo<QuestionSetSuggestion[]>(() => {
    const map = new Map<string, { value: string; count: number; sameTopic: boolean }>();
    for (const s of db.practiceSessions) {
      const trimmed = s.source.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      const isSame = s.topicId === topicId;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        if (isSame) existing.sameTopic = true;
      } else {
        map.set(key, { value: trimmed, count: 1, sameTopic: isSame });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => Number(b.sameTopic) - Number(a.sameTopic) || b.count - a.count)
      .map(({ value, count }) => ({ value, count }));
  }, [db.practiceSessions, topicId]);

  const filteredSessions = useMemo(
    () =>
      db.practiceSessions.filter(
        (s) => sectionFilter === "ALL" || s.section === sectionFilter
      ),
    [db.practiceSessions, sectionFilter]
  );

  const openNewForm = () => {
    setEditingId(null);
    setDate(toLocalDateTimeInput());
    setTotalQuestions("10");
    setCorrectAnswers("8");
    setSkippedQuestions("0");
    setEarnedPoints("40");
    setDurationMin("");
    setDurationSec("");
    setDifficulty("MEDIUM");
    setPracticeMode("TIMED");
    setFamiliarity("NEW");
    setQuestionSetId("");
    setSource("");
    setConfidenceLevel("");
    setErrorCategories([]);
    setNotes("");
    setIsRetentionCheck(false);
    setInterveningPractice(false);
    setFormErrors([]);
    setModalOpen(true);
  };

  const openEditForm = (s: PracticeSession) => {
    setEditingId(s.id);
    setEntryMode("DETAILED");
    setDate(toLocalDateTimeInput(s.date));
    setSection(s.section);
    setTopicId(s.topicId);
    setTotalQuestions(String(s.totalQuestions));
    setCorrectAnswers(s.correctAnswers !== null ? String(s.correctAnswers) : "");
    setSkippedQuestions(String(s.skippedQuestions));
    setEarnedPoints(s.earnedPoints !== null ? String(s.earnedPoints) : "");
    if (s.durationSec !== null) {
      setDurationMin(String(Math.floor(s.durationSec / 60)));
      setDurationSec(String(s.durationSec % 60));
    } else {
      setDurationMin("");
      setDurationSec("");
    }
    setDifficulty(s.difficulty);
    setPracticeMode(s.practiceMode);
    setFamiliarity(s.familiarity);
    setQuestionSetId(s.questionSetId);
    setSource(s.source);
    setConfidenceLevel(s.confidenceLevel !== null ? String(s.confidenceLevel) : "");
    setErrorCategories(s.errorCategories);
    setNotes(s.notes);
    setIsRetentionCheck(s.isRetentionCheck);
    setRetentionIntervalDays(String(s.retentionIntervalDays ?? 7));
    setInterveningPractice(s.interveningPractice);
    setFormErrors([]);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const totalQ = Number(totalQuestions);
    const skippedQ = Number(skippedQuestions || 0);
    const correctQ = section === "TKP" ? null : Number(correctAnswers);
    const incorrectQ =
      section === "TKP" || correctQ === null ? null : totalQ - correctQ - skippedQ;
    const earnedP = section === "TKP" ? Number(earnedPoints) : null;

    const hasDuration = durationMin.trim() !== "" || durationSec.trim() !== "";
    const parsedDurationSec = hasDuration
      ? Number(durationMin || 0) * 60 + Number(durationSec || 0)
      : null;

    const parsed = manualPracticeSchema.safeParse({
      date,
      section,
      topicId,
      totalQuestions: totalQ,
      correctAnswers: correctQ,
      incorrectAnswers: incorrectQ,
      skippedQuestions: skippedQ,
      earnedPoints: earnedP,
      durationSec: parsedDurationSec,
      difficulty,
      practiceMode,
      familiarity,
      questionSetId: questionSetId.trim(),
      source: source.trim(),
      confidenceLevel: confidenceLevel ? Number(confidenceLevel) : null,
      notes: notes.trim(),
      isRetentionCheck,
      retentionIntervalDays: isRetentionCheck ? Number(retentionIntervalDays) : null,
      interveningPractice,
    });

    if (!parsed.success) {
      setFormErrors(parsed.error.issues.map((i) => i.message));
      return;
    }

    const existing = editingId
      ? db.practiceSessions.find((s) => s.id === editingId)
      : null;
    const nowIso = new Date().toISOString();

    const sessionRecord: PracticeSession = {
      id: existing?.id ?? uid("prac"),
      date: new Date(parsed.data.date).toISOString(),
      section: parsed.data.section,
      topicId: parsed.data.topicId,
      subtopicId: existing?.subtopicId ?? null,
      totalQuestions: parsed.data.totalQuestions,
      attemptedQuestions: parsed.data.totalQuestions - parsed.data.skippedQuestions,
      correctAnswers: parsed.data.correctAnswers,
      incorrectAnswers: parsed.data.incorrectAnswers,
      skippedQuestions: parsed.data.skippedQuestions,
      earnedPoints: parsed.data.earnedPoints,
      maxPoints: parsed.data.totalQuestions * 5,
      durationSec: parsed.data.durationSec,
      difficulty: parsed.data.difficulty,
      practiceMode: parsed.data.practiceMode,
      familiarity: parsed.data.familiarity,
      questionSetId: parsed.data.questionSetId,
      source: parsed.data.source,
      errorCategories,
      confidenceLevel: parsed.data.confidenceLevel ?? null,
      notes: parsed.data.notes,
      timerMode: existing?.timerMode ?? null,
      status: "COMPLETED",
      evaluationMode: existing?.evaluationMode === "DETAILED" ? "DETAILED" : "QUICK",
      defaultQuestionTimeMs: existing?.defaultQuestionTimeMs ?? null,
      warningThresholdMs: existing?.warningThresholdMs ?? null,
      autoNext: existing?.autoNext ?? false,
      totalActiveDurationMs:
        parsed.data.durationSec !== null ? parsed.data.durationSec * 1000 : null,
      totalPausedDurationMs: existing?.totalPausedDurationMs ?? 0,
      pauseCount: existing?.pauseCount ?? 0,
      hadPauses: existing?.hadPauses ?? false,
      attempts: existing?.attempts ?? [],
      events: existing?.events ?? [],
      isRetentionCheck: parsed.data.isRetentionCheck,
      retentionIntervalDays: parsed.data.retentionIntervalDays ?? null,
      interveningPractice: parsed.data.interveningPractice,
      createdAt: existing?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };

    savePracticeSession(sessionRecord, Boolean(existing));
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow">PRACTICE LOG</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
            Catatan Latihan Mandiri & Timer
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Setiap perubahan data otomatis memperbarui estimasi penguasaan dan analitik. Durasi kosong tidak dianggap 0 detik.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewForm}
          className="btn-primary inline-flex items-center gap-2 px-5 min-h-[44px] text-sm self-start md:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Catat latihan</span>
        </button>
      </div>

      <PillTabs
        ariaLabel="Filter section latihan"
        value={sectionFilter}
        onChange={setSectionFilter}
        options={[
          { value: "ALL", label: "Semua", count: db.practiceSessions.length },
          {
            value: "TWK",
            label: "TWK",
            count: db.practiceSessions.filter((s) => s.section === "TWK").length,
          },
          {
            value: "TIU",
            label: "TIU",
            count: db.practiceSessions.filter((s) => s.section === "TIU").length,
          },
          {
            value: "TKP",
            label: "TKP",
            count: db.practiceSessions.filter((s) => s.section === "TKP").length,
          },
        ]}
      />

      {filteredSessions.length === 0 ? (
        <EmptyState
          title="Belum ada sesi latihan di log"
          reason="Gunakan Quick Entry untuk mencatat latihan dari buku atau platform luar dalam 15 detik, atau jalankan Smart Practice Timer."
          action={
            <button
              type="button"
              onClick={openNewForm}
              className="btn-primary px-5 min-h-[44px] text-sm"
            >
              Catat latihan pertama
            </button>
          }
        />
      ) : (
        <div className="instrument-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr
                  className="border-b"
                  style={{ borderColor: "var(--divider)", color: "var(--text-muted)" }}
                >
                  <th className="py-3.5 pl-5 pr-3 font-medium">Tanggal</th>
                  <th className="py-3.5 px-3 font-medium">Topik</th>
                  <th className="py-3.5 px-3 font-medium">Kondisi</th>
                  <th className="py-3.5 px-3 font-medium text-right">Soal</th>
                  <th className="py-3.5 px-3 font-medium text-right">Akurasi / Poin</th>
                  <th className="py-3.5 px-3 font-medium text-right">Durasi</th>
                  <th className="py-3.5 pl-3 pr-5 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredSessions.map((s) => {
                  const topic = topicMap.get(s.topicId);
                  const acc = computeSessionAccuracy(s);
                  const isPending = s.status === "AWAITING_EVALUATION";
                  return (
                    <tr
                      key={s.id}
                      className="border-b last:border-b-0"
                      style={{ borderColor: "var(--divider)" }}
                    >
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap numeric-value">
                        <span className="block">{formatDateShort(s.date)}</span>
                        <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
                          {formatTimeShort(s.date)}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2">
                          <SectionTag section={s.section} />
                          <span className="font-medium">
                            {getTopicDisplayName(s.topicId, topicMap, s.section)}
                          </span>
                        </div>
                        <p className="text-xs mt-0.5 break-all" style={{ color: "var(--text-muted)" }}>
                          {s.source ? (
                            isSafeHttpUrl(s.source) ? (
                              <a
                                href={s.source.trim()}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="underline inline-flex items-center gap-1"
                                style={{ color: "var(--link)" }}
                                title={s.source.trim()}
                              >
                                <span>{s.source.trim()}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                              </a>
                            ) : (
                              s.source
                            )
                          ) : (
                            "Sumber tidak diisi"
                          )}
                          {s.questionSetId ? ` | Paket: ${s.questionSetId}` : ""}
                          {s.timerMode ? ` | Timer: ${s.timerMode}` : ""}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-xs">
                        <span className="block font-medium">{s.practiceMode}</span>
                        <span style={{ color: "var(--text-muted)" }}>
                          {s.familiarity} | {s.difficulty}
                          {s.isRetentionCheck ? ` | Retensi H+${s.retentionIntervalDays ?? "?"}` : ""}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right numeric-value">{s.totalQuestions}</td>
                      <td className="py-3.5 px-3 text-right numeric-value">
                        {isPending ? (
                          <Link
                            href={`/timer?evaluate=${s.id}`}
                            className="font-medium underline"
                            style={{ color: "var(--link)" }}
                          >
                            Evaluasi sekarang
                          </Link>
                        ) : acc !== null ? (
                          <div>
                            <span className="font-semibold">{acc}%</span>
                            <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
                              {s.section === "TKP"
                                ? `${s.earnedPoints}/${s.maxPoints} poin`
                                : `${s.correctAnswers}/${s.totalQuestions} benar`}
                            </span>
                          </div>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right numeric-value">
                        {formatSeconds(s.durationSec)}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditForm(s)}
                            aria-label="Edit sesi latihan"
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-full border"
                            style={{ borderColor: "var(--border-subtle)" }}
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(s.id)}
                            aria-label="Hapus sesi latihan"
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-full border"
                            style={{
                              borderColor: "var(--border-subtle)",
                              color: "var(--status-negative)",
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Practice Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Sesi Latihan" : "Catat Hasil Latihan"}
        description="Gunakan Quick Entry untuk pencatatan cepat, atau Detailed Entry untuk metadata lengkap."
      >
        <div className="mb-4">
          <PillTabs
            ariaLabel="Mode pencatatan latihan"
            value={entryMode}
            onChange={setEntryMode}
            options={[
              { value: "QUICK", label: "Quick Entry" },
              { value: "DETAILED", label: "Detailed Entry" },
            ]}
          />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {formErrors.length > 0 ? (
            <div
              className="p-3 rounded-2xl border text-xs space-y-1"
              role="alert"
              style={{
                backgroundColor: "var(--tint-negative)",
                borderColor: "var(--status-negative)",
                color: "var(--status-negative)",
              }}
            >
              {formErrors.map((err) => (
                <p key={err}>{err}</p>
              ))}
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prac-date" className="block text-xs font-medium mb-1.5">
                Tanggal & waktu
              </label>
              <input
                id="prac-date"
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-control numeric-value"
                required
              />
            </div>
            <div>
              <label htmlFor="prac-section" className="block text-xs font-medium mb-1.5">
                Section
              </label>
              <select
                id="prac-section"
                value={section}
                onChange={(e) => setSection(e.target.value as SectionCode)}
                className="input-control"
              >
                <option value="TWK">TWK</option>
                <option value="TIU">TIU</option>
                <option value="TKP">TKP</option>
              </select>
            </div>
            <div>
              <label htmlFor="prac-topic" className="block text-xs font-medium mb-1.5">
                Topik
              </label>
              <select
                id="prac-topic"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="input-control"
                required
              >
                <optgroup label="Drilling Campuran">
                  <option value={MIXED_TOPIC_IDS[section]}>
                    Campuran / Random ({section})
                  </option>
                </optgroup>
                {groupedSectionTopics.map((group) => (
                  <optgroup key={group.category} label={group.category}>
                    {group.items.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prac-total" className="block text-xs font-medium mb-1.5">
                Jumlah soal
              </label>
              <input
                id="prac-total"
                type="number"
                min={1}
                value={totalQuestions}
                onChange={(e) => setTotalQuestions(e.target.value)}
                className="input-control numeric-value"
                required
              />
            </div>

            {section === "TKP" ? (
              <div>
                <label htmlFor="prac-points" className="block text-xs font-medium mb-1.5">
                  Poin TKP (maks {Number(totalQuestions || 0) * 5})
                </label>
                <input
                  id="prac-points"
                  type="number"
                  min={0}
                  max={Number(totalQuestions || 0) * 5}
                  value={earnedPoints}
                  onChange={(e) => setEarnedPoints(e.target.value)}
                  className="input-control numeric-value"
                  required
                />
              </div>
            ) : (
              <div>
                <label htmlFor="prac-correct" className="block text-xs font-medium mb-1.5">
                  Jawaban benar
                </label>
                <input
                  id="prac-correct"
                  type="number"
                  min={0}
                  max={Number(totalQuestions || 0)}
                  value={correctAnswers}
                  onChange={(e) => setCorrectAnswers(e.target.value)}
                  className="input-control numeric-value"
                  required
                />
              </div>
            )}

            <div>
              <label htmlFor="prac-skipped" className="block text-xs font-medium mb-1.5">
                Soal dilewati
              </label>
              <input
                id="prac-skipped"
                type="number"
                min={0}
                value={skippedQuestions}
                onChange={(e) => setSkippedQuestions(e.target.value)}
                className="input-control numeric-value"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prac-mode" className="block text-xs font-medium mb-1.5">
                Mode latihan
              </label>
              <select
                id="prac-mode"
                value={practiceMode}
                onChange={(e) => setPracticeMode(e.target.value as PracticeMode)}
                className="input-control"
              >
                <option value="TIMED">Timed (mandiri, berwaktu)</option>
                <option value="INDEPENDENT_UNTIMED">Independent Untimed</option>
                <option value="ASSISTED">Assisted (dengan bantuan)</option>
              </select>
            </div>
            <div>
              <label htmlFor="prac-fam" className="block text-xs font-medium mb-1.5">
                Familiaritas soal
              </label>
              <select
                id="prac-fam"
                value={familiarity}
                onChange={(e) => setFamiliarity(e.target.value as QuestionFamiliarity)}
                className="input-control"
              >
                <option value="NEW">New (soal baru)</option>
                <option value="REPEATED">Repeated (pengulangan)</option>
                <option value="UNKNOWN">Unknown</option>
              </select>
            </div>
            <div>
              <label htmlFor="prac-diff" className="block text-xs font-medium mb-1.5">
                Tingkat kesulitan (estimasi)
              </label>
              <select
                id="prac-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="input-control"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
                <option value="UNKNOWN">Unknown</option>
              </select>
            </div>
          </div>

          {entryMode === "DETAILED" ? (
            <div className="space-y-4 pt-2 border-t" style={{ borderColor: "var(--divider)" }}>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="prac-dur-min" className="block text-xs font-medium mb-1.5">
                    Durasi (menit)
                  </label>
                  <input
                    id="prac-dur-min"
                    type="number"
                    min={0}
                    value={durationMin}
                    onChange={(e) => setDurationMin(e.target.value)}
                    placeholder="Kosong jika tidak diukur"
                    className="input-control numeric-value"
                  />
                </div>
                <div>
                  <label htmlFor="prac-dur-sec" className="block text-xs font-medium mb-1.5">
                    Durasi (detik)
                  </label>
                  <input
                    id="prac-dur-sec"
                    type="number"
                    min={0}
                    max={59}
                    value={durationSec}
                    onChange={(e) => setDurationSec(e.target.value)}
                    placeholder="0-59"
                    className="input-control numeric-value"
                  />
                </div>
                <div>
                  <label htmlFor="prac-set" className="block text-xs font-medium mb-1.5">
                    ID paket soal
                  </label>
                  <QuestionSetIdInput
                    id="prac-set"
                    value={questionSetId}
                    onChange={setQuestionSetId}
                    suggestions={topicQuestionSetSuggestions}
                    placeholder="Misal: Modul-01"
                  />
                </div>
                <div>
                  <label htmlFor="prac-conf" className="block text-xs font-medium mb-1.5">
                    Keyakinan (1-5)
                  </label>
                  <select
                    id="prac-conf"
                    value={confidenceLevel}
                    onChange={(e) => setConfidenceLevel(e.target.value)}
                    className="input-control"
                  >
                    <option value="">Tidak diisi</option>
                    <option value="1">1 - Sangat ragu</option>
                    <option value="2">2 - Ragu</option>
                    <option value="3">3 - Cukup</option>
                    <option value="4">4 - Yakin</option>
                    <option value="5">5 - Sangat yakin</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="prac-source" className="block text-xs font-medium mb-1.5">
                  Sumber soal (buku, URL, atau platform)
                </label>
                <QuestionSetIdInput
                  id="prac-source"
                  value={source}
                  onChange={setSource}
                  suggestions={sourceSuggestions}
                  placeholder="Contoh: Buku SKD 2024 hal 45"
                  toggleLabel="Tampilkan sumber soal sebelumnya"
                  listboxLabel="Daftar sumber soal sebelumnya"
                  dropdownWidthClass="w-full"
                />
              </div>

              <div>
                <p className="text-xs font-medium mb-1.5">Kategori kesalahan dominan (opsional)</p>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(ERROR_CATEGORY_LABELS) as ErrorCategory[]).map((cat) => {
                    const checked = errorCategories.includes(cat);
                    return (
                      <label
                        key={cat}
                        className="nested-surface px-3 py-1.5 inline-flex items-center gap-1.5 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setErrorCategories((prev) =>
                              checked ? prev.filter((c) => c !== cat) : [...prev, cat]
                            )
                          }
                        />
                        <span>{ERROR_CATEGORY_LABELS[cat].label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="nested-surface p-3.5 space-y-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={isRetentionCheck}
                    onChange={(e) => setIsRetentionCheck(e.target.checked)}
                  />
                  <span>Tandai sesi ini sebagai Retention Check (evaluasi setelah jeda)</span>
                </label>
                {isRetentionCheck ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label htmlFor="prac-ret-days" className="block text-xs mb-1">
                        Jeda hari (1, 3, 7, 14, 30)
                      </label>
                      <input
                        id="prac-ret-days"
                        type="number"
                        min={1}
                        value={retentionIntervalDays}
                        onChange={(e) => setRetentionIntervalDays(e.target.value)}
                        className="input-control numeric-value"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs self-end pb-2.5">
                      <input
                        type="checkbox"
                        checked={interveningPractice}
                        onChange={(e) => setInterveningPractice(e.target.checked)}
                      />
                      <span>Sempat mengulang materi sebelum evaluasi</span>
                    </label>
                  </div>
                ) : null}
              </div>

              <div>
                <label htmlFor="prac-notes" className="block text-xs font-medium mb-1.5">
                  Catatan refleksi
                </label>
                <textarea
                  id="prac-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Kendala, pola soal, atau strategi yang perlu diperbaiki..."
                  className="input-control py-2.5 h-auto"
                />
              </div>
            </div>
          ) : null}

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary px-5 min-h-[44px] text-sm"
            >
              Batal
            </button>
            <button type="submit" className="btn-primary px-6 min-h-[44px] text-sm">
              {editingId ? "Simpan perubahan" : "Simpan sesi"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Hapus sesi latihan ini?"
        message="Menghapus sesi ini akan langsung menghitung ulang statistik dan status penguasaan topik terkait."
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) deletePracticeSession(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}

export default function PracticeLogPage() {
  return (
    <Suspense fallback={null}>
      <PracticeLogContent />
    </Suspense>
  );
}
