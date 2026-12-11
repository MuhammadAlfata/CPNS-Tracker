"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Plus, Timer } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { EmptyState, SectionTag } from "@/components/ui/Primitives";
import { computeSessionAccuracy } from "@/lib/analytics/engine";
import { formatDateShort } from "@/lib/utils";

export default function ReviewCenterPage() {
  const { db, scheduleReviewsForTopic, completeReviewItem } = useApp();
  const [selectedTopicId, setSelectedTopicId] = useState(db.topics[0]?.id ?? "");

  const todayIso = new Date().toISOString().slice(0, 10);
  const topicMap = useMemo(() => new Map(db.topics.map((t) => [t.id, t])), [db.topics]);

  const pending = useMemo(
    () =>
      db.reviewSchedule
        .filter((r) => r.status === "PENDING")
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [db.reviewSchedule]
  );

  const overdue = pending.filter((r) => r.dueDate < todayIso);
  const dueToday = pending.filter((r) => r.dueDate === todayIso);
  const upcoming = pending.filter((r) => r.dueDate > todayIso);

  const retentionHistory = useMemo(
    () => db.practiceSessions.filter((s) => s.isRetentionCheck),
    [db.practiceSessions]
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">REVIEW CENTER</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
          Penjadwalan Latihan Ulang & Evaluasi Retensi
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
          Jadwal jatuh tempo membantu menjaga ingatan jangka panjang (1, 3, 7, 14, 30 hari). Melewati jadwal tidak otomatis berarti materi terlupakan; retensi diukur melalui hasil latihan soal baru.
        </p>
      </div>

      {/* Quick schedule generator */}
      <section className="instrument-card p-5 flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-1">
          <label htmlFor="rev-topic" className="block text-xs font-medium mb-1.5">
            Buat jadwal retention check (H+1, H+3, H+7, H+14, H+30) untuk topik
          </label>
          <select
            id="rev-topic"
            value={selectedTopicId}
            onChange={(e) => setSelectedTopicId(e.target.value)}
            className="input-control"
          >
            {db.topics
              .filter((t) => !t.archived)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.section} / {t.name}
                </option>
              ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => {
            if (selectedTopicId) scheduleReviewsForTopic(selectedTopicId);
          }}
          className="btn-primary inline-flex items-center gap-2 px-5 min-h-[44px] text-sm shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Buat jadwal retensi</span>
        </button>
      </section>

      {/* Due / Overdue / Upcoming */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {[
          { title: "Melewati jadwal", items: overdue, empty: "Tidak ada jadwal yang terlewat." },
          { title: "Jatuh tempo hari ini", items: dueToday, empty: "Tidak ada review jatuh tempo hari ini." },
          { title: "Akan datang", items: upcoming, empty: "Belum ada jadwal mendatang." },
        ].map((group) => (
          <section key={group.title} className="instrument-card p-5 space-y-3">
            <h2 className="text-base font-semibold">
              {group.title} ({group.items.length})
            </h2>
            {group.items.length === 0 ? (
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                {group.empty}
              </p>
            ) : (
              <ul className="space-y-2.5">
                {group.items.map((item) => {
                  const topic = topicMap.get(item.topicId);
                  return (
                    <li key={item.id} className="nested-surface p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        {topic ? <SectionTag section={topic.section} /> : null}
                        <span className="text-xs numeric-value" style={{ color: "var(--text-muted)" }}>
                          H+{item.intervalDays} | {formatDateShort(item.dueDate)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold">{topic?.name ?? item.topicId}</p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Link
                          href={`/timer?topic=${item.topicId}`}
                          className="btn-secondary px-3 min-h-[36px] inline-flex items-center gap-1.5 text-xs"
                        >
                          <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Mulai uji</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => completeReviewItem(item.id)}
                          className="btn-secondary px-3 min-h-[36px] inline-flex items-center gap-1.5 text-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Selesai</span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))}
      </div>

      {/* Measured Retention History */}
      <section className="instrument-card p-5 sm:p-6 space-y-4">
        <div>
          <p className="eyebrow">RIWAYAT EVALUASI RETENSI</p>
          <h2 className="text-lg font-semibold mt-0.5">
            Hasil latihan retensi terukur ({retentionHistory.length})
          </h2>
        </div>
        {retentionHistory.length === 0 ? (
          <EmptyState
            title="Belum ada sesi Retention Check tercatat"
            reason="Saat mencatat latihan di Practice Log (Detailed Entry), centang opsi Retention Check beserta jeda harinya untuk mengukur daya ingat."
          />
        ) : (
          <ul className="space-y-2">
            {retentionHistory.map((s) => {
              const topic = topicMap.get(s.topicId);
              const acc = computeSessionAccuracy(s);
              return (
                <li
                  key={s.id}
                  className="nested-surface p-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <SectionTag section={s.section} />
                    <span className="font-medium">{topic?.name ?? s.topicId}</span>
                    <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                      H+{s.retentionIntervalDays ?? "?"}
                      {s.interveningPractice ? " (dengan latihan ulang sebelum tes)" : " (murni tanpa bantuan)"}
                    </span>
                  </div>
                  <span className="font-semibold numeric-value">
                    {acc !== null ? `${acc}%` : "Pending"} ({s.totalQuestions} soal)
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
