"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, RotateCcw, Search, Timer, Trash2 } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import {
  ConfirmDialog,
  EmptyState,
  EvidenceTag,
  LearningStatusBadge,
  Modal,
  PerformanceBadge,
  PillTabs,
  SectionTag,
} from "@/components/ui/Primitives";
import { QuestionSetIdInput, type QuestionSetSuggestion } from "@/components/ui/QuestionSetIdInput";
import type { DifficultyLevel, LearningStatus, SectionCode, Topic } from "@/types/domain";
import { computeSessionAccuracy } from "@/lib/analytics/engine";
import { formatDateShort, formatSeconds, isSafeHttpUrl, uid } from "@/lib/utils";

export default function LearningTopicsPage() {
  const {
    db,
    topicAnalyticsMap,
    addTopic,
    updateTopic,
    deleteTopic,
    scheduleReviewsForTopic,
    pushToast,
  } = useApp();

  const [sectionFilter, setSectionFilter] = useState<"ALL" | SectionCode>("ALL");
  const [search, setSearch] = useState("");
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<"OVERVIEW" | "HISTORY" | "MISTAKES" | "RETENTION">("OVERVIEW");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // New topic form state
  const [newSection, setNewSection] = useState<SectionCode>("TIU");
  const [newCategory, setNewCategory] = useState("");
  const [newName, setNewName] = useState("");
  const [newSubtopics, setNewSubtopics] = useState("");
  const [newTargetTime, setNewTargetTime] = useState(
    db.settings.timerPreferences.defaultQuestionTimeSec
  );
  const [newTargetDiff, setNewTargetDiff] = useState<DifficultyLevel>("MEDIUM");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setNewTargetTime(db.settings.timerPreferences.defaultQuestionTimeSec);
  }, [db.settings.timerPreferences.defaultQuestionTimeSec]);

  const activeTopics = useMemo(() => db.topics.filter((t) => !t.archived), [db.topics]);

  const categorySuggestions = useMemo<QuestionSetSuggestion[]>(() => {
    const map = new Map<string, { value: string; count: number }>();
    for (const t of activeTopics) {
      if (t.section !== newSection) continue;
      const trimmed = t.category.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { value: trimmed, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.value.localeCompare(b.value, "id"));
  }, [activeTopics, newSection]);

  const filteredTopics = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeTopics.filter((t) => {
      if (sectionFilter !== "ALL" && t.section !== sectionFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.subtopics.some((s) => s.name.toLowerCase().includes(q))
      );
    });
  }, [activeTopics, sectionFilter, search]);

  const selectedTopic = useMemo(
    () => db.topics.find((t) => t.id === selectedTopicId) ?? null,
    [db.topics, selectedTopicId]
  );

  const handleLearningStatusChange = (topic: Topic, nextStatus: LearningStatus) => {
    if (topic.learningStatus === nextStatus) return;
    const now = new Date().toISOString();
    updateTopic(topic.id, (prev) => ({
      ...prev,
      learningStatus: nextStatus,
      completedAt: nextStatus === "COMPLETED" ? now : prev.completedAt,
      statusHistory: [
        ...prev.statusHistory,
        { date: now, from: prev.learningStatus, to: nextStatus },
      ],
    }));
  };

  const handleToggleCompletedCheckbox = (topic: Topic) => {
    const next: LearningStatus = topic.learningStatus === "COMPLETED" ? "IN_PROGRESS" : "COMPLETED";
    handleLearningStatusChange(topic, next);
  };

  const openNewTopicModal = () => {
    setEditingTopicId(null);
    setNewSection(sectionFilter === "ALL" ? "TIU" : sectionFilter);
    setNewCategory("");
    setNewName("");
    setNewSubtopics("");
    setNewTargetTime(db.settings.timerPreferences.defaultQuestionTimeSec);
    setNewTargetDiff("MEDIUM");
    setFormError(null);
    setAddModalOpen(true);
  };

  const openEditTopicModal = (topic: Topic) => {
    setEditingTopicId(topic.id);
    setNewSection(topic.section);
    setNewCategory(topic.category);
    setNewName(topic.name);
    setNewSubtopics(topic.subtopics.map((s) => s.name).join(", "));
    setNewTargetTime(topic.targetTimeSec);
    setNewTargetDiff(topic.targetDifficulty);
    setFormError(null);
    setAddModalOpen(true);
  };

  const handleSaveTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.trim() || !newName.trim()) {
      setFormError("Kategori dan nama topik wajib diisi.");
      return;
    }
    if (newTargetTime <= 0) {
      setFormError("Target waktu harus lebih dari 0 detik.");
      return;
    }

    const parsedNames = newSubtopics
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingTopicId) {
      updateTopic(editingTopicId, (prev) => {
        const existingByName = new Map(
          prev.subtopics.map((s) => [s.name.toLowerCase(), s])
        );
        const mergedSubtopics = parsedNames.map((name) => {
          const existing = existingByName.get(name.toLowerCase());
          return existing ? { ...existing, name } : { id: uid("sub"), name, completed: false };
        });
        return {
          ...prev,
          section: newSection,
          category: newCategory.trim(),
          name: newName.trim(),
          subtopics: mergedSubtopics,
          targetTimeSec: newTargetTime,
          targetDifficulty: newTargetDiff,
        };
      });
      pushToast(`Topik "${newName.trim()}" diperbarui.`, "positive");
    } else {
      const subtopicsList = parsedNames.map((name) => ({
        id: uid("sub"),
        name,
        completed: false,
      }));
      addTopic({
        section: newSection,
        category: newCategory.trim(),
        name: newName.trim(),
        subtopics: subtopicsList,
        learningStatus: "NOT_STARTED",
        completedAt: null,
        targetTimeSec: newTargetTime,
        targetDifficulty: newTargetDiff,
        notes: "",
      });
    }

    setEditingTopicId(null);
    setNewCategory("");
    setNewName("");
    setNewSubtopics("");
    setFormError(null);
    setAddModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow">LEARNING TOPICS</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
            Taksonomi Materi TWK, TIU, dan TKP
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Status belajar (selesai dipelajari) dicatat terpisah dari status performa (bukti hasil latihan mandiri).
          </p>
        </div>

        <button
          type="button"
          onClick={openNewTopicModal}
          className="btn-primary inline-flex items-center gap-2 px-5 min-h-[44px] text-sm self-start md:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah topik</span>
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PillTabs
          ariaLabel="Filter section SKD"
          value={sectionFilter}
          onChange={setSectionFilter}
          options={[
            { value: "ALL", label: "Semua", count: activeTopics.length },
            {
              value: "TWK",
              label: "TWK",
              count: activeTopics.filter((t) => t.section === "TWK").length,
            },
            {
              value: "TIU",
              label: "TIU",
              count: activeTopics.filter((t) => t.section === "TIU").length,
            },
            {
              value: "TKP",
              label: "TKP",
              count: activeTopics.filter((t) => t.section === "TKP").length,
            },
          ]}
        />

        <div className="relative w-full sm:w-72">
          <label htmlFor="topic-search" className="sr-only">
            Cari topik atau subtopik
          </label>
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: "var(--text-muted)" }}
            aria-hidden="true"
          />
          <input
            id="topic-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari topik, kategori, subtopik..."
            className="input-control"
            style={{ paddingLeft: "40px" }}
          />
        </div>
      </div>

      {/* Topic List */}
      {filteredTopics.length === 0 ? (
        <EmptyState
          title="Tidak ada topik yang cocok"
          reason="Coba ubah kata kunci pencarian atau filter section, atau tambahkan topik baru."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSectionFilter("ALL");
              }}
              className="btn-secondary px-4 min-h-[44px] text-sm"
            >
              Reset filter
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
                  <th className="py-3.5 pl-5 pr-3 font-medium">Materi</th>
                  <th className="py-3.5 px-3 font-medium">Topik & Kategori</th>
                  <th className="py-3.5 px-3 font-medium">Performa</th>
                  <th className="py-3.5 px-3 font-medium text-right">Akurasi / Poin</th>
                  <th className="py-3.5 px-3 font-medium text-right">Waktu/Soal</th>
                  <th className="py-3.5 px-3 font-medium">Bukti</th>
                  <th className="py-3.5 pl-3 pr-5 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredTopics.map((topic) => {
                  const ta = topicAnalyticsMap.get(topic.id);
                  const isDone = topic.learningStatus === "COMPLETED";
                  return (
                    <tr
                      key={topic.id}
                      className="border-b last:border-b-0"
                      style={{ borderColor: "var(--divider)" }}
                    >
                      <td className="py-3.5 pl-5 pr-3 align-middle">
                        <label className="inline-flex items-center gap-2 min-h-[44px]">
                          <input
                            type="checkbox"
                            checked={isDone}
                            onChange={() => handleToggleCompletedCheckbox(topic)}
                            className="w-4 h-4 accent-[#151720]"
                            aria-label={`Tandai materi ${topic.name} selesai dipelajari`}
                          />
                          <span className="text-xs hidden sm:inline" style={{ color: "var(--text-muted)" }}>
                            {isDone ? "Selesai" : "Belum"}
                          </span>
                        </label>
                      </td>
                      <td className="py-3.5 px-3 align-middle">
                        <div className="flex items-center gap-2">
                          <SectionTag section={topic.section} />
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTopicId(topic.id);
                              setDetailTab("OVERVIEW");
                            }}
                            className="font-semibold text-left hover:underline"
                          >
                            {topic.name}
                          </button>
                        </div>
                        <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
                          {topic.category}
                          {topic.subtopics.length > 0
                            ? ` | ${topic.subtopics.length} subtopik`
                            : ""}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                        <PerformanceBadge status={ta?.performanceStatus ?? "NOT_ASSESSED"} />
                      </td>
                      <td className="py-3.5 px-3 align-middle text-right numeric-value">
                        {ta?.accuracy !== null && ta?.accuracy !== undefined ? `${ta.accuracy}%` : "-"}
                      </td>
                      <td className="py-3.5 px-3 align-middle text-right numeric-value">
                        {ta?.avgTimePerQuestionSec !== null && ta?.avgTimePerQuestionSec !== undefined
                          ? `${ta.avgTimePerQuestionSec}d`
                          : "-"}
                      </td>
                      <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                        <EvidenceTag
                          strength={ta?.evidenceStrength ?? "LOW"}
                          detail={`${ta?.eligibleQuestions ?? 0} soal / ${ta?.eligibleSessionsCount ?? 0} sesi`}
                        />
                      </td>
                      <td className="py-3.5 pl-3 pr-5 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/timer?topic=${topic.id}`}
                            aria-label={`Mulai latihan timer untuk ${topic.name}`}
                            className="btn-secondary min-h-[38px] px-3 inline-flex items-center gap-1.5 text-xs"
                          >
                            <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Latih</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditTopicModal(topic)}
                            aria-label={`Edit topik ${topic.name}`}
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-full border"
                            style={{ borderColor: "var(--border-subtle)" }}
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(topic.id)}
                            aria-label={`Hapus topik ${topic.name}`}
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-full border"
                            style={{ borderColor: "var(--border-subtle)", color: "var(--status-negative)" }}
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

      {/* Topic Detail Modal */}
      {selectedTopic ? (
        <Modal
          open={Boolean(selectedTopic)}
          onClose={() => setSelectedTopicId(null)}
          title={`${selectedTopic.section} / ${selectedTopic.name}`}
          description={`Kategori: ${selectedTopic.category} | Target waktu: ${selectedTopic.targetTimeSec}d/soal | Kesulitan target: ${selectedTopic.targetDifficulty}`}
          maxWidthClass="max-w-3xl"
        >
          {(() => {
            const ta = topicAnalyticsMap.get(selectedTopic.id);
            const topicSessions = db.practiceSessions.filter((s) => s.topicId === selectedTopic.id);
            const topicMistakes = db.mistakes.filter((m) => m.topicId === selectedTopic.id);
            const topicReviews = db.reviewSchedule.filter((r) => r.topicId === selectedTopic.id);

            return (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <LearningStatusBadge status={selectedTopic.learningStatus} />
                    <PerformanceBadge status={ta?.performanceStatus ?? "NOT_ASSESSED"} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/practice?new=1&topic=${selectedTopic.id}`}
                      className="btn-secondary px-4 min-h-[40px] inline-flex items-center text-xs"
                    >
                      Catat hasil
                    </Link>
                    <Link
                      href={`/timer?topic=${selectedTopic.id}`}
                      className="btn-primary px-4 min-h-[40px] inline-flex items-center text-xs"
                    >
                      Mulai latihan
                    </Link>
                  </div>
                </div>

                <PillTabs
                  ariaLabel="Tab detail topik"
                  value={detailTab}
                  onChange={setDetailTab}
                  options={[
                    { value: "OVERVIEW", label: "Ringkasan" },
                    { value: "HISTORY", label: "Riwayat", count: topicSessions.length },
                    { value: "MISTAKES", label: "Kesalahan", count: topicMistakes.length },
                    { value: "RETENTION", label: "Retensi", count: topicReviews.length },
                  ]}
                />

                {detailTab === "OVERVIEW" ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="nested-surface p-3">
                        <p className="text-xs" style={{ color: "var(--text-muted)" }}>Akurasi mandiri</p>
                        <p className="mt-1 text-lg font-semibold numeric-value">
                          {ta?.accuracy !== null && ta?.accuracy !== undefined ? `${ta.accuracy}%` : "-"}
                        </p>
                      </div>
                      <div className="nested-surface p-3">
                        <p className="text-xs" style={{ color: "var(--text-muted)" }}>Waktu rata-rata</p>
                        <p className="mt-1 text-lg font-semibold numeric-value">
                          {ta?.avgTimePerQuestionSec !== null && ta?.avgTimePerQuestionSec !== undefined
                            ? `${ta.avgTimePerQuestionSec}d`
                            : "-"}
                        </p>
                      </div>
                      <div className="nested-surface p-3">
                        <p className="text-xs" style={{ color: "var(--text-muted)" }}>Konsistensi</p>
                        <p className="mt-1 text-sm font-semibold">{ta?.consistency.label ?? "-"}</p>
                      </div>
                      <div className="nested-surface p-3">
                        <p className="text-xs" style={{ color: "var(--text-muted)" }}>Bukti mandiri</p>
                        <p className="mt-1 text-sm font-semibold numeric-value">
                          {ta?.eligibleQuestions ?? 0} soal ({ta?.eligibleSessionsCount ?? 0} sesi)
                        </p>
                      </div>
                    </div>

                    {ta && ta.masteryMissingReasons.length > 0 ? (
                      <div
                        className="p-3.5 rounded-2xl border text-xs space-y-1"
                        style={{
                          backgroundColor: "var(--tint-info)",
                          borderColor: "var(--status-info)",
                          color: "var(--status-info)",
                        }}
                      >
                        <p className="font-semibold">Syarat Mastered yang belum lengkap:</p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {ta.masteryMissingReasons.map((r) => (
                            <li key={r}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    <div>
                      <label htmlFor="detail-learning-status" className="block text-xs font-medium mb-1.5">
                        Status belajar materi (terpisah dari performa)
                      </label>
                      <select
                        id="detail-learning-status"
                        value={selectedTopic.learningStatus}
                        onChange={(e) =>
                          handleLearningStatusChange(selectedTopic, e.target.value as LearningStatus)
                        }
                        className="input-control max-w-xs"
                      >
                        <option value="NOT_STARTED">Belum mulai (Not Started)</option>
                        <option value="IN_PROGRESS">Sedang dipelajari (In Progress)</option>
                        <option value="COMPLETED">Materi selesai (Completed)</option>
                      </select>
                    </div>

                    {selectedTopic.subtopics.length > 0 ? (
                      <div>
                        <p className="text-xs font-medium mb-2">Subtopik</p>
                        <div className="flex flex-wrap gap-2">
                          {selectedTopic.subtopics.map((sub) => (
                            <label
                              key={sub.id}
                              className="nested-surface px-3 py-2 inline-flex items-center gap-2 text-xs"
                            >
                              <input
                                type="checkbox"
                                checked={sub.completed}
                                onChange={() =>
                                  updateTopic(selectedTopic.id, (prev) => ({
                                    ...prev,
                                    subtopics: prev.subtopics.map((s) =>
                                      s.id === sub.id ? { ...s, completed: !s.completed } : s
                                    ),
                                  }))
                                }
                              />
                              <span>{sub.name}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {detailTab === "HISTORY" ? (
                  topicSessions.length === 0 ? (
                    <EmptyState
                      title="Belum ada sesi latihan untuk topik ini"
                      reason="Catat latihan mandiri dengan soal baru agar status penguasaan dapat dihitung."
                    />
                  ) : (
                    <ul className="space-y-2">
                      {topicSessions.map((s) => {
                        const acc = computeSessionAccuracy(s);
                        return (
                          <li key={s.id} className="nested-surface p-3 flex items-center justify-between gap-3 text-sm">
                            <div>
                              <p className="font-medium">
                                {formatDateShort(s.date)} | {s.totalQuestions} soal ({s.difficulty})
                              </p>
                              <p className="text-xs break-all" style={{ color: "var(--text-muted)" }}>
                                {s.practiceMode} | {s.familiarity}
                                {s.source ? (
                                  <>
                                    {" | "}
                                    {isSafeHttpUrl(s.source) ? (
                                      <a
                                        href={s.source.trim()}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="underline"
                                        style={{ color: "var(--link)" }}
                                      >
                                        {s.source.trim()}
                                      </a>
                                    ) : (
                                      s.source
                                    )}
                                  </>
                                ) : null}
                              </p>
                            </div>
                            <div className="text-right numeric-value">
                              <p className="font-semibold">{acc !== null ? `${acc}%` : "Pending"}</p>
                              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                                {formatSeconds(s.durationSec)}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )
                ) : null}

                {detailTab === "MISTAKES" ? (
                  topicMistakes.length === 0 ? (
                    <EmptyState
                      title="Belum ada kesalahan tercatat"
                      reason="Dokumentasikan soal yang salah di Mistake Journal untuk mengidentifikasi pola kesalahan."
                    />
                  ) : (
                    <ul className="space-y-2">
                      {topicMistakes.map((m) => (
                        <li key={m.id} className="nested-surface p-3 text-sm">
                          <p className="font-medium">{m.questionText || "Tanpa teks soal"}</p>
                          <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                            Kategori: {m.errorCategory ?? "Belum dikategorikan"} | {formatDateShort(m.date)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )
                ) : null}

                {detailTab === "RETENTION" ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                        Evaluasi retensi utama dilakukan minimal H+7 menggunakan soal baru tanpa bantuan.
                      </p>
                      <button
                        type="button"
                        onClick={() => scheduleReviewsForTopic(selectedTopic.id)}
                        className="btn-secondary px-3.5 min-h-[38px] inline-flex items-center gap-1.5 text-xs shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Buat jadwal 1-3-7-14-30h</span>
                      </button>
                    </div>
                    {topicReviews.length === 0 ? (
                      <EmptyState
                        title="Belum ada jadwal retensi"
                        reason="Buat jadwal otomatis 1, 3, 7, 14, dan 30 hari setelah mempelajari topik ini."
                      />
                    ) : (
                      <ul className="space-y-2">
                        {topicReviews.map((r) => (
                          <li key={r.id} className="nested-surface p-3 flex items-center justify-between text-sm">
                            <span>Interval H+{r.intervalDays}</span>
                            <span className="numeric-value text-xs" style={{ color: "var(--text-muted)" }}>
                              Jatuh tempo {formatDateShort(r.dueDate)} | {r.status}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
              </div>
            );
          })()}
        </Modal>
      ) : null}

      {/* Add / Edit Topic Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => {
          setAddModalOpen(false);
          setEditingTopicId(null);
        }}
        title={editingTopicId ? "Edit Topik" : "Tambah Topik Baru"}
        description={
          editingTopicId
            ? "Perubahan nama atau detail topik otomatis tersinkronisasi ke Practice Log dan Analytics."
            : "Tambahkan materi kustom ke taksonomi TWK, TIU, atau TKP."
        }
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveTopic} className="space-y-4">
          {formError ? (
            <p className="text-sm font-medium" style={{ color: "var(--status-negative)" }}>
              {formError}
            </p>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="new-topic-section" className="block text-xs font-medium mb-1.5">
                Section
              </label>
              <select
                id="new-topic-section"
                value={newSection}
                onChange={(e) => setNewSection(e.target.value as SectionCode)}
                className="input-control"
              >
                <option value="TWK">TWK</option>
                <option value="TIU">TIU</option>
                <option value="TKP">TKP</option>
              </select>
            </div>
            <div>
              <label htmlFor="new-topic-category" className="block text-xs font-medium mb-1.5">
                Kategori
              </label>
              <QuestionSetIdInput
                id="new-topic-category"
                value={newCategory}
                onChange={setNewCategory}
                suggestions={categorySuggestions}
                placeholder="Contoh: Kemampuan numerik"
                toggleLabel="Tampilkan kategori yang sudah ada"
                listboxLabel={`Daftar kategori ${newSection}`}
                countUnit="topik"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="new-topic-name" className="block text-xs font-medium mb-1.5">
              Nama topik
            </label>
            <input
              id="new-topic-name"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Contoh: Kombinatorika dan peluang"
              className="input-control"
              required
            />
          </div>

          <div>
            <label htmlFor="new-topic-subtopics" className="block text-xs font-medium mb-1.5">
              Subtopik (pisahkan dengan koma, opsional)
            </label>
            <input
              id="new-topic-subtopics"
              type="text"
              value={newSubtopics}
              onChange={(e) => setNewSubtopics(e.target.value)}
              placeholder="Permutasi, Kombinasi, Peluang kejadian"
              className="input-control"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="new-topic-time" className="block text-xs font-medium mb-1.5">
                Target waktu per soal (detik)
              </label>
              <input
                id="new-topic-time"
                type="number"
                min={10}
                max={300}
                value={newTargetTime}
                onChange={(e) => setNewTargetTime(Number(e.target.value))}
                className="input-control numeric-value"
              />
            </div>
            <div>
              <label htmlFor="new-topic-diff" className="block text-xs font-medium mb-1.5">
                Tingkat kesulitan target
              </label>
              <select
                id="new-topic-diff"
                value={newTargetDiff}
                onChange={(e) => setNewTargetDiff(e.target.value as DifficultyLevel)}
                className="input-control"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="btn-secondary px-5 min-h-[44px] text-sm"
            >
              Batal
            </button>
            <button type="submit" className="btn-primary px-6 min-h-[44px] text-sm">
              Simpan topik
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Hapus topik ini?"
        message="Topik akan dihapus dari daftar aktif. Sesi latihan lama tetap tersimpan di Practice Log."
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) deleteTopic(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
