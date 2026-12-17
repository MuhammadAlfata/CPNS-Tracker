"use client";

import React, { useMemo, useState } from "react";
import { Calendar, CheckCircle2, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { ConfirmDialog, EmptyState, Modal, SectionTag } from "@/components/ui/Primitives";
import type { SectionCode, StudyTask } from "@/types/domain";
import { formatDateShort, toLocalDateInput, uid } from "@/lib/utils";

export default function StudyPlannerPage() {
  const { db, recommendations, saveStudyTask, deleteStudyTask } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todayIso = toLocalDateInput();
  const [date, setDate] = useState(todayIso);
  const [section, setSection] = useState<SectionCode>("TIU");
  const [topicId, setTopicId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [plannedMinutes, setPlannedMinutes] = useState(45);
  const [taskType, setTaskType] = useState<StudyTask["taskType"]>("PRACTICE");
  const [notes, setNotes] = useState("");

  const sectionTopics = useMemo(
    () => db.topics.filter((t) => !t.archived && t.section === section),
    [db.topics, section]
  );

  const overdueTasks = useMemo(
    () => db.studyTasks.filter((t) => !t.completed && t.date < todayIso),
    [db.studyTasks, todayIso]
  );

  const sortedTasks = useMemo(
    () => [...db.studyTasks].sort((a, b) => a.date.localeCompare(b.date)),
    [db.studyTasks]
  );

  const totalPlannedMin = db.studyTasks.reduce((s, t) => s + t.plannedMinutes, 0);
  const totalActualMin = db.studyTasks.reduce((s, t) => s + (t.actualMinutes ?? 0), 0);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    saveStudyTask({
      id: uid("task"),
      date,
      section,
      topicId: topicId || null,
      title: title.trim(),
      plannedMinutes,
      actualMinutes: null,
      completed: false,
      taskType,
      notes: notes.trim(),
    });
    setTitle("");
    setNotes("");
    setModalOpen(false);
  };

  const rescheduleOverdueToToday = () => {
    for (const t of overdueTasks) {
      saveStudyTask({ ...t, date: todayIso }, true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow">STUDY PLANNER</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
            Jadwal & Target Pembelajaran
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Waktu terjadwal ({totalPlannedMin} menit) dipisahkan dari waktu aktual tercatat ({totalActualMin} menit).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {overdueTasks.length > 0 ? (
            <button
              type="button"
              onClick={rescheduleOverdueToToday}
              className="btn-secondary inline-flex items-center gap-2 px-4 min-h-[44px] text-sm"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Jadwalkan ulang {overdueTasks.length} tugas tertunda</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setDate(toLocalDateInput());
              setModalOpen(true);
            }}
            className="btn-primary inline-flex items-center gap-2 px-5 min-h-[44px] text-sm"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah tugas</span>
          </button>
        </div>
      </div>

      {/* Recommendations quick-add strip */}
      {recommendations.length > 0 ? (
        <section className="instrument-card p-5 space-y-3">
          <p className="eyebrow">SARAN PRIORITAS OTOMATIS</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {recommendations.slice(0, 3).map((rec) => (
              <div key={rec.id} className="nested-surface p-3.5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <SectionTag section={rec.section} />
                    <span className="text-xs font-medium">{rec.exerciseType}</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold">{rec.title}</p>
                  <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                    {rec.evidenceSummary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    saveStudyTask({
                      id: uid("task"),
                      date: todayIso,
                      section: rec.section,
                      topicId: rec.topicId,
                      title: `${rec.title} (${rec.suggestedQuestions} soal)`,
                      plannedMinutes: 30,
                      actualMinutes: null,
                      completed: false,
                      taskType: "PRACTICE",
                      notes: rec.successTarget,
                    })
                  }
                  className="btn-secondary px-3 min-h-[38px] text-xs self-start"
                >
                  Tambahkan ke hari ini
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Task List */}
      {sortedTasks.length === 0 ? (
        <EmptyState
          title="Belum ada jadwal belajar"
          reason="Susun tugas harian atau mingguan untuk belajar materi, latihan soal, review retensi, atau simulasi tryout."
          action={
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="btn-primary px-5 min-h-[44px] text-sm"
            >
              Buat tugas pertama
            </button>
          }
        />
      ) : (
        <div className="instrument-card overflow-hidden">
          <div className="divide-y" style={{ borderColor: "var(--divider)" }}>
            {sortedTasks.map((task) => {
              const isOverdue = !task.completed && task.date < todayIso;
              return (
                <div
                  key={task.id}
                  className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        saveStudyTask(
                          {
                            ...task,
                            completed: !task.completed,
                            actualMinutes:
                              !task.completed && task.actualMinutes === null
                                ? task.plannedMinutes
                                : task.actualMinutes,
                          },
                          true
                        )
                      }
                      aria-label={task.completed ? "Tandai belum selesai" : "Tandai selesai"}
                      className="mt-0.5 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-full border"
                      style={{
                        borderColor: task.completed
                          ? "var(--status-positive)"
                          : "var(--border-control)",
                        backgroundColor: task.completed ? "var(--tint-positive)" : "transparent",
                        color: task.completed ? "var(--status-positive)" : "var(--text-muted)",
                      }}
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <SectionTag section={task.section} />
                        <span
                          className={`text-sm font-semibold ${task.completed ? "line-through opacity-65" : ""}`}
                        >
                          {task.title}
                        </span>
                        {isOverdue ? (
                          <span
                            className="text-xs px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor: "var(--tint-caution)",
                              color: "var(--status-caution)",
                            }}
                          >
                            Tertunda
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs numeric-value" style={{ color: "var(--text-muted)" }}>
                        <Calendar className="w-3.5 h-3.5 inline mr-1" aria-hidden="true" />
                        {formatDateShort(task.date)} | {task.taskType} | Rencana {task.plannedMinutes}m
                        {task.actualMinutes !== null ? ` | Aktual ${task.actualMinutes}m` : ""}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(task.id)}
                    aria-label={`Hapus tugas ${task.title}`}
                    className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-full border"
                    style={{
                      borderColor: "var(--border-subtle)",
                      color: "var(--status-negative)",
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Tugas Belajar">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="st-date" className="block text-xs font-medium mb-1.5">
                Tanggal
              </label>
              <input
                id="st-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-control numeric-value"
                required
              />
            </div>
            <div>
              <label htmlFor="st-type" className="block text-xs font-medium mb-1.5">
                Jenis aktivitas
              </label>
              <select
                id="st-type"
                value={taskType}
                onChange={(e) => setTaskType(e.target.value as StudyTask["taskType"])}
                className="input-control"
              >
                <option value="LEARN">Belajar materi</option>
                <option value="PRACTICE">Latihan soal</option>
                <option value="REVIEW">Review retensi</option>
                <option value="TRYOUT">Simulasi tryout</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="st-sec" className="block text-xs font-medium mb-1.5">
                Section
              </label>
              <select
                id="st-sec"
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
              <label htmlFor="st-topic" className="block text-xs font-medium mb-1.5">
                Topik terkait (opsional)
              </label>
              <select
                id="st-topic"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="input-control"
              >
                <option value="">Umum</option>
                {sectionTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="st-title" className="block text-xs font-medium mb-1.5">
              Judul tugas
            </label>
            <input
              id="st-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Drill 20 soal Deret Angka (45d/soal)"
              className="input-control"
              required
            />
          </div>

          <div>
            <label htmlFor="st-min" className="block text-xs font-medium mb-1.5">
              Durasi rencana (menit)
            </label>
            <input
              id="st-min"
              type="number"
              min={5}
              max={300}
              value={plannedMinutes}
              onChange={(e) => setPlannedMinutes(Number(e.target.value))}
              className="input-control numeric-value"
            />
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
              Simpan tugas
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Hapus tugas belajar?"
        message="Tugas akan dihapus dari Study Planner."
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) deleteStudyTask(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
