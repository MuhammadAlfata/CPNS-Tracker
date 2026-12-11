"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Plus, Search, Trash2 } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { ConfirmDialog, EmptyState, Modal, SectionTag } from "@/components/ui/Primitives";
import {
  ERROR_CATEGORY_LABELS,
  type ErrorCategory,
  type MistakeRecord,
  type SectionCode,
} from "@/types/domain";
import { formatDateShort, uid } from "@/lib/utils";

export default function MistakeJournalPage() {
  const { db, saveMistake, deleteMistake } = useApp();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | "UNCATEGORIZED" | ErrorCategory>("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form state
  const [section, setSection] = useState<SectionCode>("TIU");
  const [topicId, setTopicId] = useState(db.topics[0]?.id ?? "");
  const [errorCategory, setErrorCategory] = useState<"" | ErrorCategory>("CONCEPTUAL");
  const [questionText, setQuestionText] = useState("");
  const [userAnswer, setUserAnswer] = useState("");
  const [correctAnswer, setCorrectAnswer] = useState("");
  const [explanation, setExplanation] = useState("");
  const [alternativeStrategy, setAlternativeStrategy] = useState("");
  const [reflection, setReflection] = useState("");
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | null>(null);

  const sectionTopics = useMemo(
    () => db.topics.filter((t) => !t.archived && t.section === section),
    [db.topics, section]
  );

  const topicMap = useMemo(() => new Map(db.topics.map((t) => [t.id, t])), [db.topics]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.mistakes.filter((m) => {
      if (categoryFilter === "UNCATEGORIZED" && m.errorCategory !== null) return false;
      if (
        categoryFilter !== "ALL" &&
        categoryFilter !== "UNCATEGORIZED" &&
        m.errorCategory !== categoryFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        m.questionText.toLowerCase().includes(q) ||
        m.explanation.toLowerCase().includes(q) ||
        (topicMap.get(m.topicId)?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [db.mistakes, categoryFilter, search, topicMap]);

  const uncategorizedCount = db.mistakes.filter((m) => m.errorCategory === null).length;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setScreenshotDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveTopicId = sectionTopics.some((t) => t.id === topicId)
      ? topicId
      : sectionTopics[0]?.id ?? "";

    const record: MistakeRecord = {
      id: uid("err"),
      date: new Date().toISOString(),
      section,
      topicId: effectiveTopicId,
      practiceSessionId: null,
      questionText: questionText.trim(),
      screenshotDataUrl,
      userAnswer: userAnswer.trim(),
      correctAnswer: correctAnswer.trim(),
      explanation: explanation.trim(),
      alternativeStrategy: alternativeStrategy.trim(),
      reflection: reflection.trim(),
      errorCategory: errorCategory || null,
      reviewed: false,
      createdAt: new Date().toISOString(),
    };

    saveMistake(record);
    setQuestionText("");
    setUserAnswer("");
    setCorrectAnswer("");
    setExplanation("");
    setAlternativeStrategy("");
    setReflection("");
    setScreenshotDataUrl(null);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow">MISTAKE JOURNAL</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
            Dokumentasi & Diagnosis Kesalahan
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Total {db.mistakes.length} catatan kesalahan ({uncategorizedCount} belum dikategorikan).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="btn-primary inline-flex items-center gap-2 px-5 min-h-[44px] text-sm self-start md:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Catat kesalahan</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <label htmlFor="mistake-search" className="sr-only">
            Cari catatan kesalahan
          </label>
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: "var(--text-muted)" }}
            aria-hidden="true"
          />
          <input
            id="mistake-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari soal, pembahasan, atau topik..."
            className="input-control pl-10"
          />
        </div>
        <select
          aria-label="Filter kategori kesalahan"
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(e.target.value as "ALL" | "UNCATEGORIZED" | ErrorCategory)
          }
          className="input-control sm:w-64"
        >
          <option value="ALL">Semua kategori</option>
          <option value="UNCATEGORIZED">Belum dikategorikan</option>
          {(Object.keys(ERROR_CATEGORY_LABELS) as ErrorCategory[]).map((cat) => (
            <option key={cat} value={cat}>
              {ERROR_CATEGORY_LABELS[cat].label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum ada catatan kesalahan"
          reason="Simpan soal yang salah beserta penyebab spesifiknya (Conceptual, Calculation, Time pressure, dan lainnya) agar pola kesalahan terlihat jelas di Analytics."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="btn-primary px-5 min-h-[44px] text-sm"
            >
              Catat kesalahan pertama
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((m) => {
            const topic = topicMap.get(m.topicId);
            return (
              <article key={m.id} className="instrument-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <SectionTag section={m.section} />
                    <span className="text-sm font-semibold">{topic?.name ?? m.topicId}</span>
                    <span
                      className="text-xs px-2.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: m.errorCategory
                          ? "var(--tint-caution)"
                          : "var(--tint-unknown)",
                        color: m.errorCategory
                          ? "var(--status-caution)"
                          : "var(--status-unknown)",
                      }}
                    >
                      {m.errorCategory
                        ? ERROR_CATEGORY_LABELS[m.errorCategory].label
                        : "Belum dikategorikan"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs numeric-value" style={{ color: "var(--text-muted)" }}>
                      {formatDateShort(m.date)}
                    </span>
                    <button
                      type="button"
                      onClick={() => saveMistake({ ...m, reviewed: !m.reviewed }, true)}
                      className="btn-secondary px-3 min-h-[36px] inline-flex items-center gap-1.5 text-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{m.reviewed ? "Sudah direview" : "Tandai direview"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(m.id)}
                      aria-label="Hapus catatan kesalahan"
                      className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-full border"
                      style={{
                        borderColor: "var(--border-subtle)",
                        color: "var(--status-negative)",
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {m.questionText ? <p className="text-sm leading-relaxed">{m.questionText}</p> : null}

                {m.screenshotDataUrl ? (
                  <img
                    src={m.screenshotDataUrl}
                    alt={`Screenshot soal ${topic?.name ?? ""}`}
                    width={640}
                    height={360}
                    className="max-h-64 w-auto rounded-lg border object-contain"
                    style={{ borderColor: "var(--border-subtle)" }}
                  />
                ) : null}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="nested-surface p-3">
                    <p style={{ color: "var(--text-muted)" }}>Jawaban sendiri</p>
                    <p className="mt-0.5 font-medium">{m.userAnswer || "-"}</p>
                  </div>
                  <div className="nested-surface p-3">
                    <p style={{ color: "var(--text-muted)" }}>Jawaban benar</p>
                    <p className="mt-0.5 font-medium">{m.correctAnswer || "-"}</p>
                  </div>
                </div>

                {m.explanation ? (
                  <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                    <span className="font-medium">Pembahasan: </span>
                    {m.explanation}
                  </p>
                ) : null}
                {m.alternativeStrategy ? (
                  <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                    <span className="font-medium">Strategi alternatif: </span>
                    {m.alternativeStrategy}
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Catat Kesalahan Soal"
        description="Dokumentasikan penyebab kesalahan untuk mencegah pengulangan di sesi berikutnya."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="m-sec" className="block text-xs font-medium mb-1.5">
                Section
              </label>
              <select
                id="m-sec"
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
              <label htmlFor="m-topic" className="block text-xs font-medium mb-1.5">
                Topik
              </label>
              <select
                id="m-topic"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="input-control"
              >
                {sectionTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="m-cat" className="block text-xs font-medium mb-1.5">
                Kategori kesalahan
              </label>
              <select
                id="m-cat"
                value={errorCategory}
                onChange={(e) => setErrorCategory(e.target.value as "" | ErrorCategory)}
                className="input-control"
              >
                <option value="">Belum dikategorikan</option>
                {(Object.keys(ERROR_CATEGORY_LABELS) as ErrorCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {ERROR_CATEGORY_LABELS[k].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="m-q" className="block text-xs font-medium mb-1.5">
              Teks soal / Ringkasan soal
            </label>
            <textarea
              id="m-q"
              rows={2}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Salin atau ringkas soal yang salah..."
              className="input-control py-2.5 h-auto"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="m-ua" className="block text-xs font-medium mb-1.5">
                Jawaban sendiri
              </label>
              <input
                id="m-ua"
                type="text"
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                className="input-control"
              />
            </div>
            <div>
              <label htmlFor="m-ca" className="block text-xs font-medium mb-1.5">
                Jawaban benar
              </label>
              <input
                id="m-ca"
                type="text"
                value={correctAnswer}
                onChange={(e) => setCorrectAnswer(e.target.value)}
                className="input-control"
              />
            </div>
          </div>

          <div>
            <label htmlFor="m-exp" className="block text-xs font-medium mb-1.5">
              Pembahasan
            </label>
            <textarea
              id="m-exp"
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              className="input-control py-2.5 h-auto"
            />
          </div>

          <div>
            <label htmlFor="m-strat" className="block text-xs font-medium mb-1.5">
              Strategi alternatif / Refleksi
            </label>
            <input
              id="m-strat"
              type="text"
              value={alternativeStrategy}
              onChange={(e) => setAlternativeStrategy(e.target.value)}
              placeholder="Cara lebih cepat atau hal yang harus dicek ulang..."
              className="input-control"
            />
          </div>

          <div>
            <label htmlFor="m-img" className="block text-xs font-medium mb-1.5">
              Screenshot soal (opsional)
            </label>
            <input id="m-img" type="file" accept="image/*" onChange={handleFileUpload} className="text-xs" />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary px-5 min-h-[44px] text-sm"
            >
              Batal
            </button>
            <button type="submit" className="btn-primary px-6 min-h-[44px] text-sm">
              Simpan kesalahan
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Hapus catatan kesalahan?"
        message="Catatan kesalahan ini akan dihapus dari Mistake Journal dan distribusi kesalahan di Analytics."
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) deleteMistake(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
