"use client";

import React, { useEffect } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CircleDashed,
  Clock,
  HelpCircle,
  MinusCircle,
  ShieldCheck,
  X,
} from "lucide-react";
import type { EvidenceStrength, LearningStatus, PerformanceStatus, SectionCode } from "@/types/domain";
import { cn } from "@/lib/utils";

export function SectionTag({ section }: { section: SectionCode }) {
  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium tracking-wide rounded-full border"
      style={{
        fontFamily: "var(--font-ibm-plex-mono)",
        backgroundColor: "var(--surface-nested)",
        borderColor: "var(--border-subtle)",
        color: "var(--text-primary)",
      }}
    >
      {section}
    </span>
  );
}

export function PerformanceBadge({ status }: { status: PerformanceStatus }) {
  const config: Record<
    PerformanceStatus,
    { label: string; bg: string; fg: string; icon: React.ReactNode }
  > = {
    NOT_ASSESSED: {
      label: "Not Assessed",
      bg: "var(--tint-unknown)",
      fg: "var(--status-unknown)",
      icon: <MinusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    INSUFFICIENT_EVIDENCE: {
      label: "Insufficient Evidence",
      bg: "var(--tint-info)",
      fg: "var(--status-info)",
      icon: <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    WEAK: {
      label: "Weak",
      bg: "var(--tint-negative)",
      fg: "var(--status-negative)",
      icon: <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    DEVELOPING: {
      label: "Developing",
      bg: "var(--tint-caution)",
      fg: "var(--status-caution)",
      icon: <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    PROFICIENT: {
      label: "Proficient",
      bg: "var(--tint-positive)",
      fg: "var(--status-positive)",
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
    MASTERED: {
      label: "Mastered",
      bg: "var(--tint-positive)",
      fg: "var(--status-positive)",
      icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
    },
  };

  const c = config[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full"
      style={{ backgroundColor: c.bg, color: c.fg }}
    >
      {c.icon}
      <span>{c.label}</span>
    </span>
  );
}

export function LearningStatusBadge({ status }: { status: LearningStatus }) {
  const map: Record<LearningStatus, { label: string; bg: string; fg: string }> = {
    NOT_STARTED: { label: "Belum mulai", bg: "var(--tint-unknown)", fg: "var(--status-unknown)" },
    IN_PROGRESS: { label: "Sedang dipelajari", bg: "var(--tint-info)", fg: "var(--status-info)" },
    COMPLETED: { label: "Materi selesai", bg: "var(--tint-positive)", fg: "var(--status-positive)" },
  };
  const c = map[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full"
      style={{ backgroundColor: c.bg, color: c.fg }}
    >
      <CircleDashed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{c.label}</span>
    </span>
  );
}

export function EvidenceTag({ strength, detail }: { strength: EvidenceStrength; detail?: string }) {
  const labels: Record<EvidenceStrength, string> = {
    LOW: "Bukti rendah",
    MODERATE: "Bukti cukup",
    STRONGER: "Bukti kuat",
  };
  return (
    <span
      className="inline-flex items-center gap-1 text-xs"
      style={{ color: "var(--text-muted)", fontFamily: "var(--font-ibm-plex-mono)" }}
      title={detail}
    >
      <span>{labels[strength]}</span>
      {detail ? <span>({detail})</span> : null}
    </span>
  );
}

export function PillTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (val: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full border"
      style={{
        backgroundColor: "var(--surface-nested)",
        borderColor: "var(--border-subtle)",
      }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className="min-h-[38px] px-4 py-1.5 text-sm font-medium rounded-full transition-colors"
            style={{
              backgroundColor: active ? "var(--tab-active-bg)" : "transparent",
              color: active ? "var(--tab-active-text)" : "var(--text-secondary)",
            }}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined ? (
              <span className="ml-1.5 opacity-80 numeric-value">({opt.count})</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = "max-w-2xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgb(10 13 22 / 0.56)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn("instrument-card w-full max-h-[90vh] overflow-y-auto p-6", maxWidthClass)}
        style={{
          backgroundColor: "var(--surface-raised)",
          boxShadow: "var(--shadow-raised)",
        }}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b" style={{ borderColor: "var(--divider)" }}>
          <div>
            <h2 id="modal-title" className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full border"
            style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <div className="pt-4">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Hapus",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidthClass="max-w-md">
      <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        {message}
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onCancel} className="btn-secondary px-5 min-h-[44px] text-sm">
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-5 min-h-[44px] text-sm font-medium rounded-full border"
          style={{
            backgroundColor: "var(--tint-negative)",
            color: "var(--status-negative)",
            borderColor: "var(--status-negative)",
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function EmptyState({
  title,
  reason,
  action,
}: {
  title: string;
  reason: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      className="nested-surface p-6 md:p-8 text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      role="status"
    >
      <div className="max-w-xl">
        <p className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
          {title}
        </p>
        <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {reason}
        </p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3"
      role="alert"
      style={{
        backgroundColor: "var(--tint-negative)",
        borderColor: "var(--status-negative)",
        color: "var(--status-negative)",
      }}
    >
      <div className="flex items-center gap-2.5 text-sm font-medium">
        <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="btn-secondary px-4 min-h-[40px] text-xs">
          Coba muat ulang
        </button>
      ) : null}
    </div>
  );
}

export function PageSkeleton({ label = "Memuat data workspace..." }: { label?: string }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <p className="text-sm" style={{ color: "var(--text-muted)" }}>
        {label}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="instrument-card h-32 animate-pulse"
            style={{ backgroundColor: "var(--surface-nested)" }}
          />
        ))}
      </div>
      <div
        className="instrument-card h-64 animate-pulse"
        style={{ backgroundColor: "var(--surface-nested)" }}
      />
    </div>
  );
}
