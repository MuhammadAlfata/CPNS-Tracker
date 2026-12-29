"use client";

import React, { useMemo } from "react";
import Link from "next/link";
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
import { Calendar, CheckCircle2, ClipboardList, Clock, RotateCcw, Timer } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import {
  EmptyState,
  PerformanceBadge,
  SectionTag,
} from "@/components/ui/Primitives";
import { computeSessionAccuracy } from "@/lib/analytics/engine";
import { formatDateShort, formatSeconds, getTopicDisplayName, toLocalDateInput } from "@/lib/utils";
import type { SectionCode } from "@/types/domain";

export default function DashboardPage() {
  const {
    db,
    activeProfile,
    topicAnalyticsList,
    tryoutAnalytics,
    recommendations,
    resolvedTheme,
  } = useApp();

  const activeTopics = useMemo(() => db.topics.filter((t) => !t.archived), [db.topics]);
  const completedLearningCount = useMemo(
    () => activeTopics.filter((t) => t.learningStatus === "COMPLETED").length,
    [activeTopics]
  );
  const masteredOrProficientCount = useMemo(
    () =>
      topicAnalyticsList.filter(
        (ta) => ta.performanceStatus === "MASTERED" || ta.performanceStatus === "PROFICIENT"
      ).length,
    [topicAnalyticsList]
  );
  const masteredOnlyCount = useMemo(
    () => topicAnalyticsList.filter((ta) => ta.performanceStatus === "MASTERED").length,
    [topicAnalyticsList]
  );

  // Average correct response time strictly from individually matched attempts
  const matchedCorrectTime = useMemo(() => {
    const times: number[] = [];
    for (const s of db.practiceSessions) {
      if (s.status !== "COMPLETED") continue;
      for (const a of s.attempts) {
        if (
          a.answerOutcome === "CORRECT" &&
          a.completionReason !== "TIMEOUT" &&
          a.activeResponseTimeMs > 0
        ) {
          times.push(a.activeResponseTimeMs / 1000);
        }
      }
    }
    if (times.length === 0) return null;
    return {
      avgSec: Number((times.reduce((sum, v) => sum + v, 0) / times.length).toFixed(1)),
      count: times.length,
    };
  }, [db.practiceSessions]);

  const todayIso = toLocalDateInput();
  const todayTasks = useMemo(
    () => db.studyTasks.filter((t) => t.date === todayIso),
    [db.studyTasks, todayIso]
  );
  const dueReviews = useMemo(
    () =>
      db.reviewSchedule
        .filter((r) => r.status === "PENDING" && r.dueDate <= todayIso)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [db.reviewSchedule, todayIso]
  );

  const tryoutChartData = useMemo(() => {
    return [...db.tryoutSessions]
      .filter((t) => t.examProfileId === activeProfile.id && t.condition === "TIMED_FULL")
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-10)
      .map((t) => ({
        label: formatDateShort(t.date),
        name: t.name,
        total: t.totalScore,
        twk: t.twkScore,
        tiu: t.tiuScore,
        tkp: t.tkpScore,
      }));
  }, [db.tryoutSessions, activeProfile.id]);

  const topicMap = useMemo(() => new Map(db.topics.map((t) => [t.id, t])), [db.topics]);

  const daysUntilExam = useMemo(() => {
    if (!db.settings.examDate) return null;
    const diff = new Date(db.settings.examDate).getTime() - Date.now();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }, [db.settings.examDate]);

  const hasAnyActivity =
    db.practiceSessions.length > 0 || db.tryoutSessions.length > 0 || db.pomodoroLogs.length > 0;

  const sections: SectionCode[] = ["TWK", "TIU", "TKP"];
  const strokeMain = resolvedTheme === "dark" ? "#fcfcfd" : "#1d2130";
  const gridStroke = resolvedTheme === "dark" ? "#303544" : "#ebeef7";

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
            Ringkasan Kesiapan SKD
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Profil aktif: {activeProfile.name}
            {daysUntilExam !== null
              ? ` | Hitung mundur ujian: ${daysUntilExam >= 0 ? `${daysUntilExam} hari lagi` : "Sudah lewat"}`
              : " | Tanggal ujian belum diatur di Settings"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/practice?new=1"
            className="btn-secondary inline-flex items-center gap-2 px-5 min-h-[44px] text-sm"
          >
            <ClipboardList className="w-4 h-4" aria-hidden="true" />
            <span>Catat latihan</span>
          </Link>
          <Link
            href="/timer"
            className="btn-primary inline-flex items-center gap-2 px-6 min-h-[44px] text-sm"
          >
            <Timer className="w-4 h-4" aria-hidden="true" />
            <span>Mulai latihan</span>
          </Link>
        </div>
      </div>

      {/* Honest first-run guide when user has no sessions yet (DESIGN.md 7 & R-17/R-27) */}
      {!hasAnyActivity ? (
        <section className="instrument-card p-6 md:p-8">
          <p className="eyebrow">MULAI OBSERVASI</p>
          <h2 className="mt-2 text-xl font-semibold">
            Belum ada catatan latihan atau tryout
          </h2>
          <p className="mt-2 text-sm max-w-2xl leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Taksonomi awal ({activeTopics.length} topik TWK, TIU, dan TKP) dan profil penilaian{" "}
            {activeProfile.name} sudah siap. Catat hasil latihan dari buku, YouTube, atau platform
            tryout eksternal, atau jalankan Smart Practice Timer untuk mulai merekam data performa.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/timer"
              className="btn-primary inline-flex items-center gap-2 px-6 min-h-[44px] text-sm"
            >
              <Timer className="w-4 h-4" aria-hidden="true" />
              <span>Buka Smart Practice Timer</span>
            </Link>
            <Link
              href="/practice?new=1"
              className="btn-secondary inline-flex items-center gap-2 px-5 min-h-[44px] text-sm"
            >
              <span>Catat latihan manual</span>
            </Link>
            <Link
              href="/tryout"
              className="btn-secondary inline-flex items-center gap-2 px-5 min-h-[44px] text-sm"
            >
              <span>Catat hasil tryout</span>
            </Link>
          </div>
        </section>
      ) : null}

      {/* 4 KPI Cards */}
      <section aria-label="Metrik utama" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="instrument-card p-5">
          <p className="eyebrow">RATA-RATA TRYOUT</p>
          <p className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight numeric-value">
            {tryoutAnalytics.averageLastFive ? tryoutAnalytics.averageLastFive.total : "Belum ada"}
          </p>
          <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
            {tryoutAnalytics.averageLastFive
              ? `Dari ${activeProfile.maxTotalScore} maks (${tryoutAnalytics.averageLastFive.sampleSize} tryout penuh terakhir)`
              : `Skor maks ${activeProfile.maxTotalScore} | Butuh tryout penuh sebanding`}
          </p>
        </div>

        <div className="instrument-card p-5">
          <p className="eyebrow">PENGUASAAN TOPIK</p>
          <p className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight numeric-value">
            {masteredOrProficientCount}
            <span className="text-lg font-normal" style={{ color: "var(--text-muted)" }}>
              /{activeTopics.length}
            </span>
          </p>
          <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
            Proficient/Mastered ({masteredOnlyCount} Mastered). Materi selesai:{" "}
            {completedLearningCount}/{activeTopics.length}.
          </p>
        </div>

        <div className="instrument-card p-5">
          <p className="eyebrow">WAKTU JAWAB BENAR</p>
          <p className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight numeric-value">
            {matchedCorrectTime ? `${matchedCorrectTime.avgSec}d` : "Belum ada"}
          </p>
          <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
            {matchedCorrectTime
              ? `Rata-rata dari ${matchedCorrectTime.count} soal benar dengan timing rinci`
              : "Tersedia setelah evaluasi rinci di Smart Practice Timer"}
          </p>
        </div>

        <div className="instrument-card p-5">
          <p className="eyebrow">SELISIH TARGET TOTAL</p>
          <p className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight numeric-value">
            {tryoutAnalytics.targetGap
              ? `${tryoutAnalytics.targetGap.total >= 0 ? "+" : ""}${tryoutAnalytics.targetGap.total}`
              : "Belum ada"}
          </p>
          <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
            Target pribadi: {db.settings.targets.total} poin. {tryoutAnalytics.personalTargetStatus}
          </p>
        </div>
      </section>

      {/* 3 Section Performance Cards (TWK, TIU, TKP) */}
      <section aria-label="Performa per section" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sections.map((sec) => {
          const rule = activeProfile.sections[sec];
          const target =
            sec === "TWK"
              ? db.settings.targets.twk
              : sec === "TIU"
                ? db.settings.targets.tiu
                : db.settings.targets.tkp;
          const currentAvg = tryoutAnalytics.averageLastFive
            ? sec === "TWK"
              ? tryoutAnalytics.averageLastFive.twk
              : sec === "TIU"
                ? tryoutAnalytics.averageLastFive.tiu
                : tryoutAnalytics.averageLastFive.tkp
            : null;
          const gap = currentAvg !== null ? Number((currentAvg - target).toFixed(1)) : null;
          const secTopics = topicAnalyticsList.filter((t) => t.section === sec);
          const secProficient = secTopics.filter(
            (t) => t.performanceStatus === "PROFICIENT" || t.performanceStatus === "MASTERED"
          ).length;
          const secQuestions = secTopics.reduce((sum, t) => sum + t.eligibleQuestions, 0);
          const pctBar = currentAvg !== null ? Math.min(100, (currentAvg / rule.maxScore) * 100) : 0;
          const targetMarkerPct = Math.min(100, (target / rule.maxScore) * 100);

          return (
            <div key={sec} className="instrument-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <SectionTag section={sec} />
                <span className="text-xs numeric-value" style={{ color: "var(--text-muted)" }}>
                  Ambang batas: {rule.passingGrade} | Maks: {rule.maxScore}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <p className="text-2xl font-semibold numeric-value">
                  {currentAvg !== null ? currentAvg : "Belum ada tryout"}
                </p>
                <span className="text-xs numeric-value" style={{ color: "var(--text-secondary)" }}>
                  Target: {target}
                  {gap !== null ? ` (${gap >= 0 ? "+" : ""}${gap})` : ""}
                </span>
              </div>

              {/* Neutral progress track with labeled target marker */}
              <div className="relative h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--divider)" }}>
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${pctBar}%`,
                    backgroundColor: "var(--text-primary)",
                  }}
                />
                <div
                  title={`Target ${target}`}
                  className="absolute top-0 bottom-0 w-0.5"
                  style={{
                    left: `${targetMarkerPct}%`,
                    backgroundColor: "var(--color-cobalt-signal)",
                  }}
                />
              </div>

              <div className="flex items-center justify-between text-xs" style={{ color: "var(--text-muted)" }}>
                <span>
                  Topik dikuasai: {secProficient}/{secTopics.length}
                </span>
                <span className="numeric-value">{secQuestions} soal mandiri</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Main Asymmetric Workspace Band */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 8 cols: Tryout Trend + Mastery Snapshot + Recent Sessions */}
        <div className="xl:col-span-8 space-y-6">
          {/* Tryout Trend */}
          <section className="instrument-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <p className="eyebrow">TREN NILAI TRYOUT</p>
                <h2 className="text-lg font-semibold mt-0.5">
                  Apakah skor tryout penuh mendekati target {db.settings.targets.total}?
                </h2>
              </div>
              <Link
                href="/tryout"
                className="text-sm font-medium underline"
                style={{ color: "var(--link)" }}
              >
                Kelola tryout
              </Link>
            </div>

            {tryoutChartData.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={tryoutChartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: "var(--text-muted)" }} />
                    <YAxis
                      domain={[0, activeProfile.maxTotalScore]}
                      tick={{ fontSize: 12, fill: "var(--text-muted)" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--surface-raised)",
                        borderColor: "var(--border-subtle)",
                        borderRadius: 14,
                        fontSize: 13,
                      }}
                    />
                    <ReferenceLine
                      y={db.settings.targets.total}
                      stroke="var(--color-cobalt-signal)"
                      strokeDasharray="4 4"
                      label={{
                        value: `Target ${db.settings.targets.total}`,
                        position: "insideTopRight",
                        fill: "var(--link)",
                        fontSize: 12,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="total"
                      name="Skor Total"
                      stroke={strokeMain}
                      strokeWidth={2}
                      dot={{ r: 4 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                title="Belum ada grafik tren tryout"
                reason="Tambahkan minimal satu hasil tryout penuh sebanding (Timed Full) agar perkembangan nilai dapat dibandingkan terhadap target."
                action={
                  <Link href="/tryout" className="btn-secondary px-4 min-h-[44px] inline-flex items-center text-sm">
                    Catat tryout pertama
                  </Link>
                }
              />
            )}
          </section>

          {/* Compact Mastery Map */}
          <section className="instrument-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <p className="eyebrow">PETA PENGUASAAN</p>
                <h2 className="text-lg font-semibold mt-0.5">
                  Status bukti penguasaan per topik
                </h2>
              </div>
              <Link
                href="/analytics"
                className="text-sm font-medium underline"
                style={{ color: "var(--link)" }}
              >
                Buka analitik lengkap
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {topicAnalyticsList.slice(0, 8).map((ta) => (
                <div
                  key={ta.topicId}
                  className="nested-surface p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <SectionTag section={ta.section} />
                      <span className="text-sm font-medium truncate">{ta.name}</span>
                    </div>
                    <p className="mt-1 text-xs numeric-value" style={{ color: "var(--text-muted)" }}>
                      {ta.accuracy !== null ? `Akurasi ${ta.accuracy}%` : "Belum dinilai"} |{" "}
                      {ta.eligibleQuestions} soal mandiri
                    </p>
                  </div>
                  <PerformanceBadge status={ta.performanceStatus} />
                </div>
              ))}
            </div>
          </section>

          {/* Recent Practice Sessions */}
          <section className="instrument-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <p className="eyebrow">RIWAYAT TERBARU</p>
                <h2 className="text-lg font-semibold mt-0.5">Sesi latihan terakhir</h2>
              </div>
              <Link
                href="/practice"
                className="text-sm font-medium underline"
                style={{ color: "var(--link)" }}
              >
                Lihat semua sesi
              </Link>
            </div>

            {db.practiceSessions.length === 0 ? (
              <EmptyState
                title="Belum ada sesi latihan tercatat"
                reason="Setiap latihan dari buku, YouTube, atau Smart Practice Timer akan muncul di sini beserta status evaluasinya."
                action={
                  <Link href="/practice?new=1" className="btn-secondary px-4 min-h-[44px] inline-flex items-center text-sm">
                    Catat latihan
                  </Link>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b" style={{ borderColor: "var(--divider)", color: "var(--text-muted)" }}>
                      <th className="py-2.5 pr-4 font-medium">Tanggal</th>
                      <th className="py-2.5 pr-4 font-medium">Topik</th>
                      <th className="py-2.5 pr-4 font-medium">Mode</th>
                      <th className="py-2.5 pr-4 font-medium text-right">Hasil</th>
                      <th className="py-2.5 font-medium text-right">Durasi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {db.practiceSessions.slice(0, 6).map((s) => {
                      const topic = topicMap.get(s.topicId);
                      const acc = computeSessionAccuracy(s);
                      return (
                        <tr
                          key={s.id}
                          className="border-b last:border-b-0"
                          style={{ borderColor: "var(--divider)" }}
                        >
                          <td className="py-3 pr-4 whitespace-nowrap numeric-value">
                            {formatDateShort(s.date)}
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2">
                              <SectionTag section={s.section} />
                              <span className="font-medium truncate max-w-[180px]">
                                {getTopicDisplayName(s.topicId, topicMap, s.section)}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs" style={{ color: "var(--text-secondary)" }}>
                            {s.status === "AWAITING_EVALUATION" ? (
                              <Link
                                href={`/timer?evaluate=${s.id}`}
                                className="font-medium underline"
                                style={{ color: "var(--link)" }}
                              >
                                Menunggu evaluasi
                              </Link>
                            ) : (
                              `${s.practiceMode} (${s.familiarity})`
                            )}
                          </td>
                          <td className="py-3 pr-4 text-right numeric-value">
                            {acc !== null ? `${acc}%` : "Belum dievaluasi"}
                          </td>
                          <td className="py-3 text-right numeric-value">
                            {formatSeconds(s.durationSec)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Right 4 cols: Improvement Queue, Review Due, Today's Study Plan */}
        <div className="xl:col-span-4 space-y-6">
          {/* Improvement Queue */}
          <section className="instrument-card p-5">
            <p className="eyebrow">PRIORITAS PERBAIKAN</p>
            <h2 className="text-lg font-semibold mt-0.5 mb-3">Rekomendasi berbasis data</h2>
            {recommendations.length === 0 ? (
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                Belum ada rekomendasi. Mulai selesaikan topik atau catat sesi latihan agar mesin
                diagnostik dapat menentukan prioritas berdasarkan data aktual.
              </p>
            ) : (
              <ul className="space-y-3">
                {recommendations.slice(0, 4).map((rec) => (
                  <li key={rec.id} className="nested-surface p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <SectionTag section={rec.section} />
                      <span className="text-xs numeric-value" style={{ color: "var(--text-muted)" }}>
                        Saran: {rec.suggestedQuestions} soal
                      </span>
                    </div>
                    <p className="text-sm font-semibold">{rec.title}</p>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      {rec.evidenceSummary}
                    </p>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      Target: {rec.successTarget}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Review Due */}
          <section className="instrument-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="eyebrow">RETENTION CHECK</p>
                <h2 className="text-lg font-semibold mt-0.5">Review jatuh tempo</h2>
              </div>
              <Link href="/review" className="text-xs font-medium underline" style={{ color: "var(--link)" }}>
                Semua
              </Link>
            </div>
            {dueReviews.length === 0 ? (
              <div className="nested-surface p-4 text-sm" style={{ color: "var(--text-secondary)" }}>
                <div className="flex items-center gap-2 font-medium" style={{ color: "var(--text-primary)" }}>
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Tidak ada review jatuh tempo hari ini</span>
                </div>
                <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                  Jadwalkan interval 1, 3, 7, 14, dan 30 hari dari halaman Learning Topics atau Review Center.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {dueReviews.slice(0, 4).map((rev) => {
                  const topic = topicMap.get(rev.topicId);
                  return (
                    <li
                      key={rev.id}
                      className="nested-surface p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{topic?.name ?? rev.topicId}</p>
                        <p className="text-xs numeric-value" style={{ color: "var(--text-muted)" }}>
                          Interval H+{rev.intervalDays} | Jatuh tempo {formatDateShort(rev.dueDate)}
                        </p>
                      </div>
                      <Link
                        href={`/timer?topic=${rev.topicId}`}
                        className="btn-secondary px-3 min-h-[36px] inline-flex items-center text-xs shrink-0"
                      >
                        Uji
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Today's Study Plan */}
          <section className="instrument-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="eyebrow">JADWAL HARI INI</p>
                <h2 className="text-lg font-semibold mt-0.5">Study Planner</h2>
              </div>
              <Link href="/planner" className="text-xs font-medium underline" style={{ color: "var(--link)" }}>
                Kelola
              </Link>
            </div>
            {todayTasks.length === 0 ? (
              <div className="nested-surface p-4 text-sm" style={{ color: "var(--text-secondary)" }}>
                <div className="flex items-center gap-2 font-medium" style={{ color: "var(--text-primary)" }}>
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                  <span>Belum ada agenda untuk hari ini</span>
                </div>
                <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                  Susun target sesi harian di Study Planner agar waktu belajar terukur.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {todayTasks.map((task) => (
                  <li
                    key={task.id}
                    className="nested-surface p-3 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {task.completed ? (
                        <CheckCircle2
                          className="w-4 h-4 shrink-0"
                          style={{ color: "var(--status-positive)" }}
                          aria-hidden="true"
                        />
                      ) : (
                        <Clock
                          className="w-4 h-4 shrink-0"
                          style={{ color: "var(--text-muted)" }}
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`text-sm truncate ${task.completed ? "line-through opacity-70" : ""}`}
                      >
                        {task.title}
                      </span>
                    </div>
                    <span className="text-xs numeric-value shrink-0" style={{ color: "var(--text-muted)" }}>
                      {task.plannedMinutes}m
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
