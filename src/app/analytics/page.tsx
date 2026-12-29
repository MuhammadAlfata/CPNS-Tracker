"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, CheckCircle2, Clock, MinusCircle } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { EmptyState, PerformanceBadge, SectionTag } from "@/components/ui/Primitives";
import { computeSessionAccuracy, isSessionEvaluated } from "@/lib/analytics/engine";
import {
  ERROR_CATEGORY_LABELS,
  type DifficultyLevel,
  type ErrorCategory,
  type PracticeMode,
  type QuestionFamiliarity,
  type SectionCode,
} from "@/types/domain";
import { formatDateShort, toLocalDateInput } from "@/lib/utils";

export default function AnalyticsPage() {
  const { db, topicAnalyticsList, resolvedTheme } = useApp();

  const [sectionFilter, setSectionFilter] = useState<"ALL" | SectionCode>("ALL");
  const [difficultyFilter, setDifficultyFilter] = useState<"ALL" | DifficultyLevel>("ALL");
  const [modeFilter, setModeFilter] = useState<"ALL" | PracticeMode>("ALL");
  const [familiarityFilter, setFamiliarityFilter] = useState<"ALL" | QuestionFamiliarity>("ALL");

  const activeFilterCount =
    (sectionFilter !== "ALL" ? 1 : 0) +
    (difficultyFilter !== "ALL" ? 1 : 0) +
    (modeFilter !== "ALL" ? 1 : 0) +
    (familiarityFilter !== "ALL" ? 1 : 0);

  const filteredSessions = useMemo(
    () =>
      db.practiceSessions.filter((s) => {
        if (sectionFilter !== "ALL" && s.section !== sectionFilter) return false;
        if (difficultyFilter !== "ALL" && s.difficulty !== difficultyFilter) return false;
        if (modeFilter !== "ALL" && s.practiceMode !== modeFilter) return false;
        if (familiarityFilter !== "ALL" && s.familiarity !== familiarityFilter) return false;
        return true;
      }),
    [db.practiceSessions, sectionFilter, difficultyFilter, modeFilter, familiarityFilter]
  );

  const filteredTopics = useMemo(
    () =>
      topicAnalyticsList.filter(
        (ta) => sectionFilter === "ALL" || ta.section === sectionFilter
      ),
    [topicAnalyticsList, sectionFilter]
  );

  const trendData = useMemo(
    () =>
      [...filteredSessions]
        .filter(isSessionEvaluated)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-20)
        .map((s) => ({
          date: formatDateShort(s.date),
          accuracy: computeSessionAccuracy(s) ?? 0,
          questions: s.totalQuestions,
        })),
    [filteredSessions]
  );

  const speedAccuracyData = useMemo(
    () =>
      filteredSessions
        .filter((s) => isSessionEvaluated(s) && s.durationSec !== null && s.durationSec > 0)
        .map((s) => ({
          avgSec: Number(((s.durationSec ?? 0) / s.totalQuestions).toFixed(1)),
          accuracy: computeSessionAccuracy(s) ?? 0,
          questions: s.totalQuestions,
          section: s.section,
        })),
    [filteredSessions]
  );

  const errorStats = useMemo(() => {
    const counts = new Map<string, number>();
    let uncategorized = 0;
    for (const m of db.mistakes) {
      if (sectionFilter !== "ALL" && m.section !== sectionFilter) continue;
      if (!m.errorCategory) {
        uncategorized += 1;
      } else {
        counts.set(m.errorCategory, (counts.get(m.errorCategory) ?? 0) + 1);
      }
    }
    const rows = (Object.keys(ERROR_CATEGORY_LABELS) as ErrorCategory[])
      .map((cat) => ({
        category: ERROR_CATEGORY_LABELS[cat].label,
        count: counts.get(cat) ?? 0,
      }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count);

    const totalMistakes = rows.reduce((s, r) => s + r.count, 0) + uncategorized;
    return {
      rows,
      uncategorized,
      totalMistakes,
      uncategorizedPct:
        totalMistakes > 0 ? Number(((uncategorized / totalMistakes) * 100).toFixed(1)) : 0,
    };
  }, [db.mistakes, sectionFilter]);

  const statusDistribution = useMemo(() => {
    const counts = {
      NOT_ASSESSED: 0,
      INSUFFICIENT_EVIDENCE: 0,
      WEAK: 0,
      DEVELOPING: 0,
      PROFICIENT: 0,
      MASTERED: 0,
    };
    for (const ta of filteredTopics) {
      counts[ta.performanceStatus] += 1;
    }
    return [
      { label: "Not Assessed", count: counts.NOT_ASSESSED },
      { label: "Insufficient", count: counts.INSUFFICIENT_EVIDENCE },
      { label: "Weak", count: counts.WEAK },
      { label: "Developing", count: counts.DEVELOPING },
      { label: "Proficient", count: counts.PROFICIENT },
      { label: "Mastered", count: counts.MASTERED },
    ];
  }, [filteredTopics]);

  // 28-day Activity Calendar Heatmap (activity != mastery)
  const activityDays = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of db.practiceSessions) {
      const day = toLocalDateInput(s.date);
      map.set(day, (map.get(day) ?? 0) + s.totalQuestions);
    }
    for (const p of db.pomodoroLogs) {
      const day = toLocalDateInput(p.date);
      map.set(day, (map.get(day) ?? 0) + p.focusMinutes);
    }
    return Array.from({ length: 28 }, (_, i) => {
      const d = new Date(Date.now() - (27 - i) * 24 * 60 * 60 * 1000);
      const iso = toLocalDateInput(d);
      return { iso, value: map.get(iso) ?? 0 };
    });
  }, [db.practiceSessions, db.pomodoroLogs]);

  const strokeMain = resolvedTheme === "dark" ? "#fcfcfd" : "#1d2130";
  const gridStroke = resolvedTheme === "dark" ? "#303544" : "#ebeef7";

  const speedAnalysis = useMemo(() => {
    const topicMap = new Map(db.topics.map((t) => [t.id, t]));
    const rows = filteredTopics.map((ta) => {
      const topic = topicMap.get(ta.topicId);
      const targetSec = topic?.targetTimeSec ?? db.settings.timerPreferences.defaultQuestionTimeSec;
      const timedSessions = filteredSessions.filter(
        (s) => s.topicId === ta.topicId && s.durationSec !== null && s.durationSec > 0 && s.totalQuestions > 0
      );
      const totalDurSec = timedSessions.reduce((sum, s) => sum + (s.durationSec ?? 0), 0);
      const totalQ = timedSessions.reduce((sum, s) => sum + s.totalQuestions, 0);
      const avgSec = totalQ > 0 ? Number((totalDurSec / totalQ).toFixed(1)) : null;
      const deltaSec = avgSec !== null ? Number((avgSec - targetSec).toFixed(1)) : null;

      let status: "NO_DATA" | "ON_TARGET" | "NEEDS_IMPROVEMENT" | "SLOW" = "NO_DATA";
      let note = "Catat durasi latihan atau pakai Smart Practice Timer";
      if (avgSec !== null) {
        if (avgSec <= targetSec) {
          status = "ON_TARGET";
          note =
            ta.accuracy !== null && ta.accuracy < 75
              ? "Kecepatan sudah cukup, fokus tingkatkan akurasi"
              : "Kecepatan sudah memenuhi target, pertahankan ritme";
        } else if (avgSec <= targetSec * 1.2) {
          status = "NEEDS_IMPROVEMENT";
          note = `Perlu ditingkatkan: latihan speed drill menuju <= ${targetSec}d/soal`;
        } else {
          status = "SLOW";
          note = `Terlalu lambat (+${deltaSec}d): latih kelancaran konsep & speed drill`;
        }
      }

      return {
        topicId: ta.topicId,
        section: ta.section,
        category: ta.category,
        name: ta.name,
        targetSec,
        avgSec,
        deltaSec,
        timedQuestions: totalQ,
        timedSessions: timedSessions.length,
        status,
        note,
      };
    });

    // Sort: slowest needing improvement first, then on-target, then no-data
    const rank = { SLOW: 0, NEEDS_IMPROVEMENT: 1, ON_TARGET: 2, NO_DATA: 3 };
    rows.sort(
      (a, b) =>
        rank[a.status] - rank[b.status] ||
        (b.deltaSec ?? -999) - (a.deltaSec ?? -999)
    );

    const allTimed = filteredSessions.filter(
      (s) => s.durationSec !== null && s.durationSec > 0 && s.totalQuestions > 0
    );
    const overallDur = allTimed.reduce((sum, s) => sum + (s.durationSec ?? 0), 0);
    const overallQ = allTimed.reduce((sum, s) => sum + s.totalQuestions, 0);

    return {
      rows,
      overallAvgSec: overallQ > 0 ? Number((overallDur / overallQ).toFixed(1)) : null,
      overallQuestions: overallQ,
      onTargetCount: rows.filter((r) => r.status === "ON_TARGET").length,
      needsWorkCount: rows.filter((r) => r.status === "NEEDS_IMPROVEMENT" || r.status === "SLOW").length,
      noDataCount: rows.filter((r) => r.status === "NO_DATA").length,
    };
  }, [db.topics, db.settings.timerPreferences.defaultQuestionTimeSec, filteredTopics, filteredSessions]);

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">DIAGNOSTIC ANALYTICS</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
          Analisis Kemampuan, Kecepatan, dan Pola Kesalahan
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
          Semua visualisasi dihitung langsung dari data latihan mentah yang tercatat. Tingkat kesulitan bersifat estimasi subjektif pengguna.
        </p>
      </div>

      {/* Global Filter Bar */}
      <section aria-label="Filter analitik" className="instrument-card p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label htmlFor="an-sec" className="block text-xs font-medium mb-1">
              Section
            </label>
            <select
              id="an-sec"
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value as "ALL" | SectionCode)}
              className="input-control"
            >
              <option value="ALL">Semua Section</option>
              <option value="TWK">TWK</option>
              <option value="TIU">TIU</option>
              <option value="TKP">TKP</option>
            </select>
          </div>
          <div>
            <label htmlFor="an-diff" className="block text-xs font-medium mb-1">
              Kesulitan
            </label>
            <select
              id="an-diff"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as "ALL" | DifficultyLevel)}
              className="input-control"
            >
              <option value="ALL">Semua Kesulitan</option>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
              <option value="UNKNOWN">Unknown</option>
            </select>
          </div>
          <div>
            <label htmlFor="an-mode" className="block text-xs font-medium mb-1">
              Kondisi latihan
            </label>
            <select
              id="an-mode"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as "ALL" | PracticeMode)}
              className="input-control"
            >
              <option value="ALL">Semua Mode</option>
              <option value="TIMED">Timed</option>
              <option value="INDEPENDENT_UNTIMED">Independent Untimed</option>
              <option value="ASSISTED">Assisted</option>
            </select>
          </div>
          <div>
            <label htmlFor="an-fam" className="block text-xs font-medium mb-1">
              Familiaritas soal
            </label>
            <select
              id="an-fam"
              value={familiarityFilter}
              onChange={(e) => setFamiliarityFilter(e.target.value as "ALL" | QuestionFamiliarity)}
              className="input-control"
            >
              <option value="ALL">Semua</option>
              <option value="NEW">New</option>
              <option value="REPEATED">Repeated</option>
            </select>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs numeric-value" style={{ color: "var(--text-muted)" }}>
              Filter aktif: {activeFilterCount}
            </span>
            <button
              type="button"
              onClick={() => {
                setSectionFilter("ALL");
                setDifficultyFilter("ALL");
                setModeFilter("ALL");
                setFamiliarityFilter("ALL");
              }}
              disabled={activeFilterCount === 0}
              className="btn-secondary px-4 min-h-[44px] text-xs"
            >
              Reset
            </button>
          </div>
        </div>
      </section>

      {/* Mastery Heatmap (Topics x Difficulty) */}
      <section className="instrument-card p-5 sm:p-6">
        <p className="eyebrow">MASTERY HEATMAP</p>
        <h2 className="text-lg font-semibold mt-0.5">
          Bagaimana akurasi tiap topik pada berbagai tingkat kesulitan?
        </h2>
        <p className="text-xs mt-1 mb-4" style={{ color: "var(--text-muted)" }}>
          Sel kosong (-) berarti belum ada data, bukan skor 0%. Status penguasaan membutuhkan minimal 30 soal, 3 sesi, dan 2 paket soal mandiri.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--divider)", color: "var(--text-muted)" }}>
                <th className="py-2.5 pr-4 font-medium">Topik</th>
                <th className="py-2.5 px-2 font-medium">Status</th>
                <th className="py-2.5 px-2 font-medium text-center">Easy</th>
                <th className="py-2.5 px-2 font-medium text-center">Medium</th>
                <th className="py-2.5 px-2 font-medium text-center">Hard</th>
                <th className="py-2.5 pl-2 font-medium text-right">Sampel</th>
              </tr>
            </thead>
            <tbody>
              {filteredTopics.map((ta) => {
                const byDiff = new Map(ta.difficultyBreakdown.map((d) => [d.difficulty, d]));
                return (
                  <tr
                    key={ta.topicId}
                    className="border-b last:border-b-0"
                    style={{ borderColor: "var(--divider)" }}
                  >
                    <td className="py-2.5 pr-4">
                      <div className="flex items-center gap-2">
                        <SectionTag section={ta.section} />
                        <span className="font-medium">{ta.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <PerformanceBadge status={ta.performanceStatus} />
                    </td>
                    {(["EASY", "MEDIUM", "HARD"] as DifficultyLevel[]).map((d) => {
                      const item = byDiff.get(d);
                      const acc = item?.accuracy ?? null;
                      const bg =
                        acc === null
                          ? "var(--surface-nested)"
                          : acc >= 70
                            ? "var(--tint-positive)"
                            : acc >= 50
                              ? "var(--tint-caution)"
                              : "var(--tint-negative)";
                      const fg =
                        acc === null
                          ? "var(--text-muted)"
                          : acc >= 70
                            ? "var(--status-positive)"
                            : acc >= 50
                              ? "var(--status-caution)"
                              : "var(--status-negative)";
                      return (
                        <td key={d} className="py-2 px-1.5 text-center">
                          <span
                            className="inline-block min-w-[64px] px-2 py-1 rounded-lg numeric-value font-medium"
                            style={{ backgroundColor: bg, color: fg }}
                            title={item ? `${item.questions} soal (${item.sessions} sesi)` : "Belum ada data"}
                          >
                            {acc !== null ? `${acc}%` : "-"}
                          </span>
                        </td>
                      );
                    })}
                    <td className="py-2.5 pl-2 text-right numeric-value" style={{ color: "var(--text-muted)" }}>
                      {ta.eligibleQuestions} soal
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Speed per Topic Analysis */}
      <section className="instrument-card p-5 sm:p-6 space-y-4">
        <div>
          <p className="eyebrow">ANALISIS KECEPATAN PER MATERI</p>
          <h2 className="text-lg font-semibold mt-0.5">
            Berapa rata-rata waktu per soal dan materi mana yang perlu dipercepat?
          </h2>
          <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
            Dihitung hanya dari sesi yang mencatat durasi (durasi kosong tidak dianggap 0 detik), dibandingkan terhadap target waktu tiap materi.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="nested-surface p-3.5">
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Rata-rata keseluruhan</p>
            <p className="mt-1 text-2xl font-semibold numeric-value">
              {speedAnalysis.overallAvgSec !== null ? `${speedAnalysis.overallAvgSec}d/soal` : "-"}
            </p>
            <p className="text-xs mt-0.5 numeric-value" style={{ color: "var(--text-muted)" }}>
              Dari {speedAnalysis.overallQuestions} soal berdurasi
            </p>
          </div>
          <div className="nested-surface p-3.5">
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Sudah cukup (memenuhi target)</p>
            <p className="mt-1 text-2xl font-semibold numeric-value" style={{ color: "var(--status-positive)" }}>
              {speedAnalysis.onTargetCount} materi
            </p>
          </div>
          <div className="nested-surface p-3.5">
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Perlu ditingkatkan</p>
            <p className="mt-1 text-2xl font-semibold numeric-value" style={{ color: "var(--status-caution)" }}>
              {speedAnalysis.needsWorkCount} materi
            </p>
            <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
              {speedAnalysis.noDataCount} materi belum ada data durasi
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--divider)", color: "var(--text-muted)" }}>
                <th className="py-2.5 pr-4 font-medium">Materi</th>
                <th className="py-2.5 px-3 font-medium text-right">Rata-rata</th>
                <th className="py-2.5 px-3 font-medium text-right">Target</th>
                <th className="py-2.5 px-3 font-medium text-right">Selisih</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 pl-3 font-medium">Saran tindak lanjut</th>
              </tr>
            </thead>
            <tbody>
              {speedAnalysis.rows.map((row) => {
                const badgeStyle =
                  row.status === "ON_TARGET"
                    ? { bg: "var(--tint-positive)", fg: "var(--status-positive)", label: "Sudah cukup", icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> }
                    : row.status === "NEEDS_IMPROVEMENT"
                      ? { bg: "var(--tint-caution)", fg: "var(--status-caution)", label: "Perlu ditingkatkan", icon: <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> }
                      : row.status === "SLOW"
                        ? { bg: "var(--tint-negative)", fg: "var(--status-negative)", label: "Perlu ditingkatkan", icon: <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> }
                        : { bg: "var(--tint-unknown)", fg: "var(--status-unknown)", label: "Belum ada data", icon: <MinusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> };

                return (
                  <tr
                    key={row.topicId}
                    className="border-b last:border-b-0"
                    style={{ borderColor: "var(--divider)" }}
                  >
                    <td className="py-2.5 pr-4">
                      <div className="flex items-center gap-2">
                        <SectionTag section={row.section} />
                        <span className="font-medium">{row.name}</span>
                      </div>
                      <p className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                        {row.category} | {row.timedQuestions} soal ({row.timedSessions} sesi)
                      </p>
                    </td>
                    <td className="py-2.5 px-3 text-right numeric-value font-semibold">
                      {row.avgSec !== null ? `${row.avgSec}d` : "-"}
                    </td>
                    <td className="py-2.5 px-3 text-right numeric-value" style={{ color: "var(--text-muted)" }}>
                      {row.targetSec}d
                    </td>
                    <td className="py-2.5 px-3 text-right numeric-value">
                      {row.deltaSec !== null
                        ? `${row.deltaSec > 0 ? "+" : ""}${row.deltaSec}d`
                        : "-"}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full"
                        style={{ backgroundColor: badgeStyle.bg, color: badgeStyle.fg }}
                      >
                        {badgeStyle.icon}
                        <span>{badgeStyle.label}</span>
                      </span>
                    </td>
                    <td className="py-2.5 pl-3 text-xs" style={{ color: "var(--text-secondary)" }}>
                      {row.note}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Two-Column Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="instrument-card p-5 sm:p-6">
          <p className="eyebrow">TREN AKURASI LATIHAN</p>
          <h2 className="text-lg font-semibold mt-0.5 mb-4">
            Apakah akurasi sesi latihan meningkat dari waktu ke waktu?
          </h2>
          {trendData.length > 0 ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: "var(--text-muted)" }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: "var(--text-muted)" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--surface-raised)",
                      borderColor: "var(--border-subtle)",
                      borderRadius: 14,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="accuracy"
                    name="Akurasi (%)"
                    stroke={strokeMain}
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              title="Belum ada tren akurasi"
              reason="Catat minimal satu sesi latihan terevaluasi yang cocok dengan filter di atas."
            />
          )}
        </section>

        <section className="instrument-card p-5 sm:p-6">
          <p className="eyebrow">MATRIKS KECEPATAN & AKURASI</p>
          <h2 className="text-lg font-semibold mt-0.5 mb-4">
            Hubungan rata-rata waktu per soal (detik) dan akurasi (%)
          </h2>
          {speedAccuracyData.length > 0 ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart>
                  <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="avgSec"
                    name="Waktu/soal"
                    unit="d"
                    tick={{ fontSize: 12, fill: "var(--text-muted)" }}
                  />
                  <YAxis
                    type="number"
                    dataKey="accuracy"
                    name="Akurasi"
                    unit="%"
                    domain={[0, 100]}
                    tick={{ fontSize: 12, fill: "var(--text-muted)" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--surface-raised)",
                      borderColor: "var(--border-subtle)",
                      borderRadius: 14,
                    }}
                  />
                  <Scatter name="Sesi" data={speedAccuracyData} fill="var(--color-cobalt-signal)" isAnimationActive={false} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              title="Belum ada data kecepatan terukur"
              reason="Sesi latihan memerlukan durasi yang dicatat (atau berasal dari Smart Practice Timer) agar dapat dipetakan."
            />
          )}
        </section>
      </div>

      {/* Error Distribution & Topic Coverage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="instrument-card p-5 sm:p-6">
          <p className="eyebrow">DISTRIBUSI KESALAHAN</p>
          <h2 className="text-lg font-semibold mt-0.5">
            Kategori kesalahan apa yang paling sering terjadi?
          </h2>
          <p className="text-xs mt-1 mb-4" style={{ color: "var(--text-muted)" }}>
            Total tercatat: {errorStats.totalMistakes} kesalahan | Belum dikategorikan:{" "}
            {errorStats.uncategorized} ({errorStats.uncategorizedPct}%)
          </p>
          {errorStats.rows.length > 0 ? (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={errorStats.rows} layout="vertical" margin={{ left: 24 }}>
                  <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "var(--text-muted)" }} />
                  <YAxis type="category" dataKey="category" width={120} tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--surface-raised)",
                      borderColor: "var(--border-subtle)",
                      borderRadius: 14,
                    }}
                  />
                  <Bar dataKey="count" name="Jumlah" fill={strokeMain} radius={[0, 6, 6, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              title="Belum ada kategori kesalahan tercatat"
              reason="Catat kesalahan pada Mistake Journal untuk melihat distribusi penyebab kesalahan."
            />
          )}
        </section>

        <section className="instrument-card p-5 sm:p-6 space-y-5">
          <div>
            <p className="eyebrow">CAKUPAN PENGUASAAN TOPIK</p>
            <h2 className="text-lg font-semibold mt-0.5">
              Distribusi status bukti penguasaan ({filteredTopics.length} topik)
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {statusDistribution.map((item) => (
              <div key={item.label} className="nested-surface p-3">
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>{item.label}</p>
                <p className="mt-1 text-2xl font-semibold numeric-value">{item.count}</p>
              </div>
            ))}
          </div>

          <div>
            <p className="eyebrow mb-2">KALENDER AKTIVITAS (28 HARI TERAKHIR)</p>
            <p className="text-xs mb-2.5" style={{ color: "var(--text-muted)" }}>
              Menunjukkan konsistensi aktivitas latihan dan fokus Pomodoro, bukan tingkat penguasaan materi.
            </p>
            <div className="grid grid-cols-7 gap-1.5">
              {activityDays.map((day) => {
                const bg =
                  day.value === 0
                    ? "var(--surface-nested)"
                    : day.value < 15
                      ? "var(--tint-positive)"
                      : "var(--color-mint-tint)";
                return (
                  <div
                    key={day.iso}
                    title={`${day.iso}: ${day.value} aktivitas`}
                    className="h-7 rounded-md border flex items-center justify-center text-[10px] numeric-value"
                    style={{
                      backgroundColor: bg,
                      borderColor: "var(--border-subtle)",
                      color: day.value >= 15 ? "#0b3d28" : "var(--text-muted)",
                    }}
                  >
                    {day.iso.slice(8)}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
