"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export interface QuestionSetSuggestion {
  value: string;
  count: number;
}

export function QuestionSetIdInput({
  id,
  value,
  onChange,
  suggestions,
  placeholder = "Misal: Modul-01",
  toggleLabel = "Tampilkan ID paket soal sebelumnya",
  listboxLabel = "Daftar saran sebelumnya",
  dropdownWidthClass = "min-w-full w-max max-w-[min(360px,85vw)]",
  countUnit = "sesi",
  required = false,
}: {
  id: string;
  value: string;
  onChange: (next: string) => void;
  suggestions: QuestionSetSuggestion[];
  placeholder?: string;
  toggleLabel?: string;
  listboxLabel?: string;
  dropdownWidthClass?: string;
  countUnit?: string;
  required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [hoveredValue, setHoveredValue] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return suggestions;
    return suggestions.filter((s) => s.value.toLowerCase().includes(q));
  }, [suggestions, value]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveIdx(-1);
        setHoveredValue(null);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp") && suggestions.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActiveIdx(0);
      return;
    }
    if (!open) return;

    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      setActiveIdx(-1);
      setHoveredValue(null);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((prev) => (filtered.length === 0 ? -1 : (prev + 1) % filtered.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((prev) =>
        filtered.length === 0 ? -1 : prev <= 0 ? filtered.length - 1 : prev - 1
      );
    } else if (e.key === "Enter" && activeIdx >= 0 && filtered[activeIdx]) {
      e.preventDefault();
      onChange(filtered[activeIdx].value);
      setOpen(false);
      setActiveIdx(-1);
      setHoveredValue(null);
    }
  };

  const hasSuggestions = suggestions.length > 0;
  const previewText = hoveredValue ?? (activeIdx >= 0 ? filtered[activeIdx]?.value ?? null : null);

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open && filtered.length > 0}
          aria-autocomplete="list"
          aria-controls={`${id}-listbox`}
          autoComplete="off"
          title={value || undefined}
          value={value}
          onFocus={() => {
            if (hasSuggestions) setOpen(true);
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setActiveIdx(-1);
            if (hasSuggestions) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          required={required}
          className="input-control"
          style={hasSuggestions ? { paddingRight: "42px" } : undefined}
        />

        {hasSuggestions ? (
          <button
            type="button"
            tabIndex={-1}
            aria-label={toggleLabel}
            onClick={() => setOpen((v) => !v)}
            className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl"
            style={{ color: "var(--text-muted)" }}
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>
        ) : null}
      </div>

      {open && filtered.length > 0 ? (
        <div
          className={`absolute left-0 z-50 mt-1.5 rounded-[14px] border overflow-hidden ${dropdownWidthClass}`}
          style={{
            backgroundColor: "var(--surface-raised)",
            borderColor: "var(--border-control)",
            boxShadow: "var(--shadow-raised)",
          }}
        >
          <ul
            id={`${id}-listbox`}
            role="listbox"
            aria-label={listboxLabel}
            className="max-h-52 overflow-y-auto py-1"
            onMouseLeave={() => setHoveredValue(null)}
          >
            {filtered.map((item, idx) => {
              const isHighlighted = idx === activeIdx || hoveredValue === item.value;
              return (
                <li key={item.value} role="option" aria-selected={item.value === value}>
                  <button
                    type="button"
                    title={item.value}
                    onMouseEnter={() => setHoveredValue(item.value)}
                    onFocus={() => setHoveredValue(item.value)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onChange(item.value);
                      setOpen(false);
                      setActiveIdx(-1);
                      setHoveredValue(null);
                    }}
                    className="w-full px-3 py-2 text-left text-sm flex items-center justify-between gap-3 min-h-[40px]"
                    style={{
                      backgroundColor: isHighlighted ? "var(--surface-nested)" : "transparent",
                      color: "var(--text-primary)",
                    }}
                  >
                    <span className="truncate font-medium">{item.value}</span>
                    <span
                      className="text-xs shrink-0 numeric-value"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {item.count} {countUnit}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {previewText ? (
            <div
              className="px-3 py-2 border-t text-xs break-all leading-relaxed"
              style={{
                borderColor: "var(--divider)",
                backgroundColor: "var(--surface-nested)",
                color: "var(--text-secondary)",
                fontFamily: "var(--font-ibm-plex-mono)",
              }}
            >
              {previewText}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
