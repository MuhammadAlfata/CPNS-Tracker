"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, LogOut, RotateCcw } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { ConfirmDialog, PillTabs } from "@/components/ui/Primitives";
import { downloadTextFile } from "@/lib/utils";
import type { UserSettings } from "@/types/domain";

export default function SettingsPage() {
  const router = useRouter();
  const { user, storageBackend, logout, db, updateSettings, resetAllData, pushToast } = useApp();

  const [examDate, setExamDate] = useState(db.settings.examDate ?? "");
  const [twkTarget, setTwkTarget] = useState(db.settings.targets.twk);
  const [tiuTarget, setTiuTarget] = useState(db.settings.targets.tiu);
  const [tkpTarget, setTkpTarget] = useState(db.settings.targets.tkp);
  const [defaultQTime, setDefaultQTime] = useState(
    db.settings.timerPreferences.defaultQuestionTimeSec
  );
  const [warnSec, setWarnSec] = useState(db.settings.timerPreferences.warningThresholdSec);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setExamDate(db.settings.examDate ?? "");
    setTwkTarget(db.settings.targets.twk);
    setTiuTarget(db.settings.targets.tiu);
    setTkpTarget(db.settings.targets.tkp);
    setDefaultQTime(db.settings.timerPreferences.defaultQuestionTimeSec);
    setWarnSec(db.settings.timerPreferences.warningThresholdSec);
  }, [db.settings]);

  const totalTarget = twkTarget + tiuTarget + tkpTarget;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings((prev) => ({
      ...prev,
      examDate: examDate || null,
      targets: {
        twk: twkTarget,
        tiu: tiuTarget,
        tkp: tkpTarget,
        total: totalTarget,
      },
      timerPreferences: {
        ...prev.timerPreferences,
        defaultQuestionTimeSec: defaultQTime,
        warningThresholdSec: Math.min(warnSec, Math.max(0, defaultQTime - 1)),
      },
    }));
  };

  const exportJson = () => {
    downloadTextFile(
      `skd-lab-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(db, null, 2),
      "application/json"
    );
    pushToast("Data JSON berhasil diunduh.", "positive");
  };

  const exportPracticeCsv = () => {
    const header = [
      "id",
      "date",
      "section",
      "topicId",
      "totalQuestions",
      "correctAnswers",
      "incorrectAnswers",
      "skippedQuestions",
      "earnedPoints",
      "durationSec",
      "difficulty",
      "practiceMode",
      "familiarity",
      "status",
    ].join(",");
    const rows = db.practiceSessions.map((s) =>
      [
        s.id,
        s.date,
        s.section,
        s.topicId,
        s.totalQuestions,
        s.correctAnswers ?? "",
        s.incorrectAnswers ?? "",
        s.skippedQuestions,
        s.earnedPoints ?? "",
        s.durationSec ?? "",
        s.difficulty,
        s.practiceMode,
        s.familiarity,
        s.status,
      ].join(",")
    );
    downloadTextFile(
      `skd-lab-practice-${new Date().toISOString().slice(0, 10)}.csv`,
      [header, ...rows].join("\n"),
      "text/csv;charset=utf-8;"
    );
    pushToast("Data Practice Log CSV berhasil diunduh.", "positive");
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <p className="eyebrow">SETTINGS</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
          Target Nilai, Preferensi Timer, dan Ekspor Data
        </h1>
      </div>

      {/* Account & Database */}
      <section className="instrument-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="eyebrow">AKUN & PENYIMPANAN</p>
          <h2 className="text-base font-semibold">{user?.name ?? "Pengguna"}</h2>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {user?.email}
          </p>
          <p className="text-xs" style={{ color: "var(--text-muted)", fontFamily: "var(--font-ibm-plex-mono)" }}>
            Database aktif: {storageBackend === "mongodb" ? "MongoDB" : "Local JSON"}
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout();
            router.replace("/login");
          }}
          className="btn-secondary inline-flex items-center gap-2 px-5 min-h-[44px] text-sm self-start sm:self-auto"
          style={{ color: "var(--status-negative)" }}
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Keluar dari akun</span>
        </button>
      </section>

      {/* Theme */}
      <section className="instrument-card p-5 sm:p-6 space-y-3">
        <p className="eyebrow">TAMPILAN</p>
        <h2 className="text-base font-semibold">Mode tema</h2>
        <PillTabs
          ariaLabel="Pilih mode tema"
          value={db.settings.theme}
          onChange={(t: UserSettings["theme"]) =>
            updateSettings((prev) => ({ ...prev, theme: t }))
          }
          options={[
            { value: "light", label: "Terang (Light)" },
            { value: "dark", label: "Gelap (Dark)" },
            { value: "system", label: "Ikuti sistem" },
          ]}
        />
      </section>

      {/* Targets & Timer Defaults */}
      <form onSubmit={handleSave} className="instrument-card p-5 sm:p-6 space-y-5">
        <div>
          <p className="eyebrow">TARGET PRIBADI SKD</p>
          <h2 className="text-base font-semibold mt-0.5">
            Target skor per section (Total otomatis: {totalTarget} / 550)
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="set-twk" className="block text-xs font-medium mb-1.5">
              Target TWK (maks 150)
            </label>
            <input
              id="set-twk"
              type="number"
              min={65}
              max={150}
              value={twkTarget}
              onChange={(e) => setTwkTarget(Number(e.target.value))}
              className="input-control numeric-value"
            />
          </div>
          <div>
            <label htmlFor="set-tiu" className="block text-xs font-medium mb-1.5">
              Target TIU (maks 175)
            </label>
            <input
              id="set-tiu"
              type="number"
              min={80}
              max={175}
              value={tiuTarget}
              onChange={(e) => setTiuTarget(Number(e.target.value))}
              className="input-control numeric-value"
            />
          </div>
          <div>
            <label htmlFor="set-tkp" className="block text-xs font-medium mb-1.5">
              Target TKP (maks 225)
            </label>
            <input
              id="set-tkp"
              type="number"
              min={166}
              max={225}
              value={tkpTarget}
              onChange={(e) => setTkpTarget(Number(e.target.value))}
              className="input-control numeric-value"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t" style={{ borderColor: "var(--divider)" }}>
          <div>
            <label htmlFor="set-exam-date" className="block text-xs font-medium mb-1.5">
              Target tanggal ujian SKD
            </label>
            <input
              id="set-exam-date"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="input-control numeric-value"
            />
          </div>
          <div>
            <label htmlFor="set-qtime" className="block text-xs font-medium mb-1.5">
              Default waktu/soal (detik)
            </label>
            <input
              id="set-qtime"
              type="number"
              min={10}
              max={300}
              value={defaultQTime}
              onChange={(e) => setDefaultQTime(Number(e.target.value))}
              className="input-control numeric-value"
            />
          </div>
          <div>
            <label htmlFor="set-warn" className="block text-xs font-medium mb-1.5">
              Default peringatan (detik)
            </label>
            <input
              id="set-warn"
              type="number"
              min={0}
              max={Math.max(0, defaultQTime - 1)}
              value={warnSec}
              onChange={(e) => setWarnSec(Number(e.target.value))}
              className="input-control numeric-value"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="btn-primary px-6 min-h-[44px] text-sm">
            Simpan pengaturan
          </button>
        </div>
      </form>

      {/* Data Export (PRD Section 17) */}
      <section className="instrument-card p-5 sm:p-6 space-y-3">
        <p className="eyebrow">EKSPOR DATA</p>
        <h2 className="text-base font-semibold">Unduh cadangan data mentah</h2>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Seluruh riwayat latihan, timing per soal, tryout, kesalahan, dan catatan dapat diekspor kapan saja.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={exportJson}
            className="btn-secondary inline-flex items-center gap-2 px-5 min-h-[44px] text-sm"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Ekspor JSON lengkap</span>
          </button>
          <button
            type="button"
            onClick={exportPracticeCsv}
            className="btn-secondary inline-flex items-center gap-2 px-5 min-h-[44px] text-sm"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Ekspor Practice Log (CSV)</span>
          </button>
        </div>
      </section>

      {/* Destructive Zone (visually separated per DESIGN.md Section 11) */}
      <section
        className="instrument-card p-5 sm:p-6 space-y-3"
        style={{ borderColor: "var(--status-negative)" }}
      >
        <p className="eyebrow" style={{ color: "var(--status-negative)" }}>
          ZONA BERISIKO
        </p>
        <h2 className="text-base font-semibold">Reset seluruh data workspace</h2>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Menghapus semua sesi latihan, tryout, kesalahan, jadwal, dan catatan, lalu mengembalikan taksonomi awal SKD 2024.
        </p>
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-full border text-sm font-medium"
          style={{
            backgroundColor: "var(--tint-negative)",
            color: "var(--status-negative)",
            borderColor: "var(--status-negative)",
          }}
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>Reset semua data</span>
        </button>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Reset seluruh data SKD Lab?"
        message="Tindakan ini akan menghapus seluruh data latihan, tryout, kesalahan, dan catatan yang tersimpan secara permanen. Ekspor JSON terlebih dahulu jika kamu ingin menyimpan cadangan."
        confirmLabel="Ya, reset semua data"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetAllData();
          setConfirmReset(false);
        }}
      />
    </div>
  );
}
