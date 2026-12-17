"use client";

import React, { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CheckCircle2, Pencil, Plus, Trash2, XCircle } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { ConfirmDialog, EmptyState, Modal } from "@/components/ui/Primitives";
import { tryoutInputSchema } from "@/lib/validation";
import type { TryoutSession } from "@/types/domain";
import { formatDateShort, toLocalDateInput, uid } from "@/lib/utils";

export default function TryoutTrackerPage() {
  const {
    db,
    activeProfile,
    topicAnalyticsList,
    tryoutAnalytics,
    saveTryoutSession,
    deleteTryoutSession,
    resolvedTheme,
  } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form fields
  const [date, setDate] = useState(() => toLocalDateInput());
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState("");
  const [twkScore, setTwkScore] = useState("90");
  const [tiuScore, setTiuScore] = useState("110");
  const [tkpScore, setTkpScore] = useState("180");
  const [durationHours, setDurationHours] = useState("1");
  const [durationMins, setDurationMins] = useState("40");
  const [unansweredCount, setUnansweredCount] = useState("0");
  const [condition, setCondition] = useState<TryoutSession["condition"]>("TIMED_FULL");
  const [notes, setNotes] = useState("");
  const [formErrors, setFormErrors] = useState<string[]>([]);

  const masteredOrProficient = useMemo(
    () =>
      topicAnalyticsList.filter(
        (t) => t.performanceStatus === "PROFICIENT" || t.performanceStatus === "MASTERED"
      ).length,
    [topicAnalyticsList]
  );

  const chartData = useMemo(
    () =>
      [...db.tryoutSessions]
        .filter((t) => t.examProfileId === activeProfile.id && t.condition === "TIMED_FULL")
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((t) => ({
          date: formatDateShort(t.date),
          name: t.name,
          total: t.totalScore,
          twk: t.twkScore,
          tiu: t.tiuScore,
          tkp: t.tkpScore,
        })),
    [db.tryoutSessions, activeProfile.id]
  );

  const openNew = () => {
    setEditingId(null);
    setDate(toLocalDateInput());
    setName("");
    setPlatform("");
    setTwkScore("");
    setTiuScore("");
    setTkpScore("");
    setDurationHours(String(Math.floor(activeProfile.durationMinutes / 60)));
    setDurationMins(String(activeProfile.durationMinutes % 60));
    setUnansweredCount("0");
    setCondition("TIMED_FULL");
    setNotes("");
    setFormErrors([]);
    setModalOpen(true);
  };

  const openEdit = (t: TryoutSession) => {
    setEditingId(t.id);
    setDate(toLocalDateInput(t.date));
    setName(t.name);
    setPlatform(t.platform);
    setTwkScore(String(t.twkScore));
    setTiuScore(String(t.tiuScore));
    setTkpScore(String(t.tkpScore));
    if (t.durationMinutes !== null) {
      setDurationHours(String(Math.floor(t.durationMinutes / 60)));
      setDurationMins(String(t.durationMinutes % 60));
    } else {
      setDurationHours("");
      setDurationMins("");
    }
    setUnansweredCount(String(t.unansweredCount));
    setCondition(t.condition);
    setNotes(t.notes);
    setFormErrors([]);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hasDuration = durationHours.trim() !== "" || durationMins.trim() !== "";
    const computedDurationMinutes = hasDuration
      ? Number(durationHours || 0) * 60 + Number(durationMins || 0)
      : null;

    const parsed = tryoutInputSchema.safeParse({
      date,
      name: name.trim(),
      platform: platform.trim(),
      examProfileId: activeProfile.id,
      twkScore: Number(twkScore),
      tiuScore: Number(tiuScore),
      tkpScore: Number(tkpScore),
      totalQuestions: activeProfile.totalQuestions,
      durationMinutes: computedDurationMinutes,
      unansweredCount: Number(unansweredCount || 0),
      condition,
      notes: notes.trim(),
    });

    if (!parsed.success) {
      setFormErrors(parsed.error.issues.map((i) => i.message));
      return;
    }

    const totalScore = parsed.data.twkScore + parsed.data.tiuScore + parsed.data.tkpScore;
    const record: TryoutSession = {
      id: editingId ?? uid("to"),
      ...parsed.data,
      totalScore,
      createdAt: new Date().toISOString(),
    };
    saveTryoutSession(record, Boolean(editingId));
    setModalOpen(false);
  };

  const strokeMain = resolvedTheme === "dark" ? "#fcfcfd" : "#1d2130";
  const gridStroke = resolvedTheme === "dark" ? "#303544" : "#ebeef7";

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow">TRYOUT TRACKER & EXAM READINESS</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
            Simulasi SKD & Evaluasi Kesiapan
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Profil: {activeProfile.name} {activeProfile.isHistorical ? "(referensi historis 2024)" : ""} |{" "}
            TWK {activeProfile.sections.TWK.passingGrade}/{activeProfile.sections.TWK.maxScore}, TIU{" "}
            {activeProfile.sections.TIU.passingGrade}/{activeProfile.sections.TIU.maxScore}, TKP{" "}
            {activeProfile.sections.TKP.passingGrade}/{activeProfile.sections.TKP.maxScore}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="btn-primary inline-flex items-center gap-2 px-5 min-h-[44px] text-sm self-start md:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Catat hasil tryout</span>
        </button>
      </div>

      {/* Three separated readiness indicators (PRD Section 10) */}
      <section aria-label="Tiga indikator kesiapan ujian" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="instrument-card p-5 space-y-1.5">
          <p className="eyebrow">PASSING GRADE READINESS</p>
          <p className="text-lg font-semibold">{tryoutAnalytics.passingGradeStatus}</p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Ambang batas umum: TWK {activeProfile.sections.TWK.passingGrade}, TIU{" "}
            {activeProfile.sections.TIU.passingGrade}, TKP {activeProfile.sections.TKP.passingGrade}.
          </p>
        </div>

        <div className="instrument-card p-5 space-y-1.5">
          <p className="eyebrow">PERSONAL TARGET READINESS</p>
          <p className="text-lg font-semibold">{tryoutAnalytics.personalTargetStatus}</p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Target pribadi: TWK {db.settings.targets.twk}, TIU {db.settings.targets.tiu}, TKP{" "}
            {db.settings.targets.tkp} (Total {db.settings.targets.total}).
          </p>
        </div>

        <div className="instrument-card p-5 space-y-1.5">
          <p className="eyebrow">TOPIC MASTERY READINESS</p>
          <p className="text-lg font-semibold numeric-value">
            {masteredOrProficient} / {topicAnalyticsList.length} topik
          </p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Jumlah topik yang sudah mencapai status Proficient atau Mastered berdasarkan latihan mandiri.
          </p>
        </div>
      </section>

      {/* Summary metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="instrument-card p-5">
          <p className="eyebrow">SKOR TERBARU</p>
          <p className="mt-1 text-3xl font-semibold numeric-value">
            {tryoutAnalytics.latest ? tryoutAnalytics.latest.totalScore : "-"}
          </p>
          <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
            {tryoutAnalytics.latest
              ? `${tryoutAnalytics.latest.name} (${formatDateShort(tryoutAnalytics.latest.date)})`
              : "Belum ada data"}
          </p>
        </div>
        <div className="instrument-card p-5">
          <p className="eyebrow">PERSONAL BEST</p>
          <p className="mt-1 text-3xl font-semibold numeric-value">
            {tryoutAnalytics.personalBest ? tryoutAnalytics.personalBest.totalScore : "-"}
          </p>
          <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
            {tryoutAnalytics.personalBest
              ? `TWK ${tryoutAnalytics.personalBest.twkScore} | TIU ${tryoutAnalytics.personalBest.tiuScore} | TKP ${tryoutAnalytics.personalBest.tkpScore}`
              : "Belum ada data"}
          </p>
        </div>
        <div className="instrument-card p-5">
          <p className="eyebrow">RATA-RATA 5 TRYOUT PENUH</p>
          <p className="mt-1 text-3xl font-semibold numeric-value">
            {tryoutAnalytics.averageLastFive ? tryoutAnalytics.averageLastFive.total : "-"}
          </p>
          <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
            {tryoutAnalytics.averageLastFive
              ? `Dari ${tryoutAnalytics.averageLastFive.sampleSize} simulasi penuh sebanding`
              : "Minimal 1 simulasi penuh (Timed Full)"}
          </p>
        </div>
      </section>

      {/* Trend Chart */}
      <section className="instrument-card p-5 sm:p-6">
        <p className="eyebrow">GRAFIK PERKEMBANGAN</p>
        <h2 className="text-lg font-semibold mt-0.5 mb-4">
          Tren skor total tryout penuh dibandingkan target {db.settings.targets.total}
        </h2>
        {chartData.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: "var(--text-muted)" }} />
                <YAxis
                  domain={[0, activeProfile.maxTotalScore]}
                  tick={{ fontSize: 12, fill: "var(--text-muted)" }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface-raised)",
                    borderColor: "var(--border-subtle)",
                    borderRadius: 14,
                  }}
                />
                <ReferenceLine
                  y={db.settings.targets.total}
                  stroke="var(--color-cobalt-signal)"
                  strokeDasharray="4 4"
                />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="Total"
                  stroke={strokeMain}
                  strokeWidth={2}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyState
            title="Belum ada tryout penuh yang tercatat"
            reason="Catat hasil tryout penuh (Timed Full) dari CAT BKN atau platform tryout lain untuk melihat tren skor."
            action={
              <button type="button" onClick={openNew} className="btn-secondary px-4 min-h-[44px] text-sm">
                Catat tryout
              </button>
            }
          />
        )}
      </section>

      {/* History Table */}
      <section className="instrument-card overflow-hidden">
        <div className="p-5 border-b" style={{ borderColor: "var(--divider)" }}>
          <h2 className="text-lg font-semibold">Riwayat Tryout ({db.tryoutSessions.length})</h2>
        </div>
        {db.tryoutSessions.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="Riwayat tryout masih kosong"
              reason="Nilai tryout tanpa rincian topik tidak digunakan untuk mengestimasi penguasaan topik individual."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr
                  className="border-b"
                  style={{ borderColor: "var(--divider)", color: "var(--text-muted)" }}
                >
                  <th className="py-3 pl-5 pr-3 font-medium">Tanggal</th>
                  <th className="py-3 px-3 font-medium">Nama & Platform</th>
                  <th className="py-3 px-3 font-medium text-right">TWK</th>
                  <th className="py-3 px-3 font-medium text-right">TIU</th>
                  <th className="py-3 px-3 font-medium text-right">TKP</th>
                  <th className="py-3 px-3 font-medium text-right">Total</th>
                  <th className="py-3 px-3 font-medium">Ambang batas</th>
                  <th className="py-3 pl-3 pr-5 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {db.tryoutSessions.map((t) => {
                  const passed =
                    t.twkScore >= activeProfile.sections.TWK.passingGrade &&
                    t.tiuScore >= activeProfile.sections.TIU.passingGrade &&
                    t.tkpScore >= activeProfile.sections.TKP.passingGrade;
                  return (
                    <tr
                      key={t.id}
                      className="border-b last:border-b-0"
                      style={{ borderColor: "var(--divider)" }}
                    >
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap numeric-value">
                        {formatDateShort(t.date)}
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-medium">{t.name}</p>
                        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                          {t.platform || "Platform tidak diisi"} | {t.condition}
                          {t.durationMinutes !== null
                            ? ` | ${
                                Math.floor(t.durationMinutes / 60) > 0
                                  ? `${Math.floor(t.durationMinutes / 60)}j ${t.durationMinutes % 60}m`
                                  : `${t.durationMinutes}m`
                              }`
                            : ""}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-right numeric-value">{t.twkScore}</td>
                      <td className="py-3.5 px-3 text-right numeric-value">{t.tiuScore}</td>
                      <td className="py-3.5 px-3 text-right numeric-value">{t.tkpScore}</td>
                      <td className="py-3.5 px-3 text-right font-semibold numeric-value">
                        {t.totalScore}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {passed ? (
                          <span
                            className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full"
                            style={{
                              backgroundColor: "var(--tint-positive)",
                              color: "var(--status-positive)",
                            }}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Lulus PG</span>
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full"
                            style={{
                              backgroundColor: "var(--tint-negative)",
                              color: "var(--status-negative)",
                            }}
                          >
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Belum PG</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(t)}
                            aria-label={`Edit tryout ${t.name}`}
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-full border"
                            style={{ borderColor: "var(--border-subtle)" }}
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(t.id)}
                            aria-label={`Hapus tryout ${t.name}`}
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
        )}
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Hasil Tryout" : "Catat Hasil Tryout SKD"}
        description={`Menggunakan profil penilaian ${activeProfile.name}.`}
      >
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="to-date" className="block text-xs font-medium mb-1.5">
                Tanggal
              </label>
              <input
                id="to-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-control numeric-value"
                required
              />
            </div>
            <div>
              <label htmlFor="to-name" className="block text-xs font-medium mb-1.5">
                Nama tryout
              </label>
              <input
                id="to-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Tryout SKD Paket 01"
                className="input-control"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="to-platform" className="block text-xs font-medium mb-1.5">
                Platform / Sumber
              </label>
              <input
                id="to-platform"
                type="text"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                placeholder="Contoh: CAT BKN, JadiASN, Buku"
                className="input-control"
              />
            </div>
            <div>
              <label htmlFor="to-cond" className="block text-xs font-medium mb-1.5">
                Kondisi simulasi
              </label>
              <select
                id="to-cond"
                value={condition}
                onChange={(e) => setCondition(e.target.value as TryoutSession["condition"])}
                className="input-control"
              >
                <option value="TIMED_FULL">Timed Full (100 menit, penuh)</option>
                <option value="UNTIMED">Untimed (tanpa batas waktu)</option>
                <option value="PARTIAL">Partial (sebagian section)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="to-twk" className="block text-xs font-medium mb-1.5">
                Nilai TWK (maks 150)
              </label>
              <input
                id="to-twk"
                type="number"
                min={0}
                max={150}
                value={twkScore}
                onChange={(e) => setTwkScore(e.target.value)}
                className="input-control numeric-value"
                required
              />
            </div>
            <div>
              <label htmlFor="to-tiu" className="block text-xs font-medium mb-1.5">
                Nilai TIU (maks 175)
              </label>
              <input
                id="to-tiu"
                type="number"
                min={0}
                max={175}
                value={tiuScore}
                onChange={(e) => setTiuScore(e.target.value)}
                className="input-control numeric-value"
                required
              />
            </div>
            <div>
              <label htmlFor="to-tkp" className="block text-xs font-medium mb-1.5">
                Nilai TKP (maks 225)
              </label>
              <input
                id="to-tkp"
                type="number"
                min={0}
                max={225}
                value={tkpScore}
                onChange={(e) => setTkpScore(e.target.value)}
                className="input-control numeric-value"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="to-dur-hr" className="block text-xs font-medium mb-1.5">
                Durasi (jam)
              </label>
              <input
                id="to-dur-hr"
                type="number"
                min={0}
                max={10}
                value={durationHours}
                onChange={(e) => setDurationHours(e.target.value)}
                placeholder="0"
                className="input-control numeric-value"
              />
            </div>
            <div>
              <label htmlFor="to-dur-min" className="block text-xs font-medium mb-1.5">
                Durasi (menit)
              </label>
              <input
                id="to-dur-min"
                type="number"
                min={0}
                max={59}
                value={durationMins}
                onChange={(e) => setDurationMins(e.target.value)}
                placeholder="0-59"
                className="input-control numeric-value"
              />
              {durationHours.trim() !== "" || durationMins.trim() !== "" ? (
                <p className="mt-1 text-xs numeric-value" style={{ color: "var(--text-muted)" }}>
                  Total: {Number(durationHours || 0) * 60 + Number(durationMins || 0)} menit
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="to-unans" className="block text-xs font-medium mb-1.5">
                Soal tidak terjawab
              </label>
              <input
                id="to-unans"
                type="number"
                min={0}
                value={unansweredCount}
                onChange={(e) => setUnansweredCount(e.target.value)}
                className="input-control numeric-value"
              />
            </div>
          </div>

          <div>
            <label htmlFor="to-notes" className="block text-xs font-medium mb-1.5">
              Catatan evaluasi tryout
            </label>
            <textarea
              id="to-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Manajemen waktu, section terberat, strategi berikutnya..."
              className="input-control py-2.5 h-auto"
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
              Simpan tryout
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Hapus catatan tryout ini?"
        message="Statistik rata-rata dan kesiapan ujian akan langsung dihitung ulang."
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) deleteTryoutSession(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
