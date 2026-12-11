"use client";

import React, { useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { ConfirmDialog, EmptyState, Modal, SectionTag } from "@/components/ui/Primitives";
import type { SectionCode, StudyNote } from "@/types/domain";
import { formatDateShort, uid } from "@/lib/utils";

export default function NotesPage() {
  const { db, saveNote, deleteNote } = useApp();

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [section, setSection] = useState<SectionCode>("TIU");
  const [topicId, setTopicId] = useState("");
  const [content, setContent] = useState("");
  const [tagsText, setTagsText] = useState("");

  const sectionTopics = useMemo(
    () => db.topics.filter((t) => !t.archived && t.section === section),
    [db.topics, section]
  );

  const topicMap = useMemo(() => new Map(db.topics.map((t) => [t.id, t])), [db.topics]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return db.notes;
    return db.notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [db.notes, search]);

  const openNew = () => {
    setEditingId(null);
    setTitle("");
    setContent("");
    setTagsText("");
    setTopicId("");
    setModalOpen(true);
  };

  const openEdit = (n: StudyNote) => {
    setEditingId(n.id);
    setTitle(n.title);
    setSection(n.section);
    setTopicId(n.topicId ?? "");
    setContent(n.content);
    setTagsText(n.tags.join(", "));
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const now = new Date().toISOString();
    const existing = editingId ? db.notes.find((n) => n.id === editingId) : null;
    saveNote(
      {
        id: existing?.id ?? uid("note"),
        title: title.trim(),
        section,
        topicId: topicId || null,
        content: content.trim(),
        tags: tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      },
      Boolean(existing)
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="eyebrow">STUDY NOTES</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
            Catatan Materi, Rumus, dan Strategi
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Simpan ringkasan pasal UUD 1945, rumus cepat TIU, atau pola prioritas TKP yang terhubung ke topik.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="btn-primary inline-flex items-center gap-2 px-5 min-h-[44px] text-sm self-start md:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tulis catatan</span>
        </button>
      </div>

      <div className="relative max-w-md">
        <label htmlFor="notes-search" className="sr-only">
          Cari catatan
        </label>
        <Search
          className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ color: "var(--text-muted)" }}
          aria-hidden="true"
        />
        <input
          id="notes-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari judul, isi, atau tag..."
          className="input-control pl-10"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum ada catatan belajar"
          reason="Buat catatan rumus, konsep, atau rangkuman strategi untuk mempermudah review sebelum tryout."
          action={
            <button type="button" onClick={openNew} className="btn-primary px-5 min-h-[44px] text-sm">
              Tulis catatan pertama
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((note) => {
            const topic = note.topicId ? topicMap.get(note.topicId) : null;
            return (
              <article key={note.id} className="instrument-card p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <SectionTag section={note.section} />
                      {topic ? (
                        <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                          {topic.name}
                        </span>
                      ) : null}
                    </div>
                    <span className="text-xs numeric-value" style={{ color: "var(--text-muted)" }}>
                      {formatDateShort(note.updatedAt)}
                    </span>
                  </div>
                  <h2 className="mt-2.5 text-base font-semibold">{note.title}</h2>
                  <p
                    className="mt-2 text-sm whitespace-pre-wrap leading-relaxed"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {note.content}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t" style={{ borderColor: "var(--divider)" }}>
                  <div className="flex flex-wrap gap-1.5">
                    {note.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: "var(--surface-nested)",
                          color: "var(--text-muted)",
                        }}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(note)}
                      aria-label={`Edit catatan ${note.title}`}
                      className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-full border"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(note.id)}
                      aria-label={`Hapus catatan ${note.title}`}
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
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Catatan" : "Tulis Catatan Baru"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="n-title" className="block text-xs font-medium mb-1.5">
              Judul catatan
            </label>
            <input
              id="n-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Rumus cepat perbandingan berbalik nilai"
              className="input-control"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="n-sec" className="block text-xs font-medium mb-1.5">
                Section
              </label>
              <select
                id="n-sec"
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
              <label htmlFor="n-topic" className="block text-xs font-medium mb-1.5">
                Topik terkait (opsional)
              </label>
              <select
                id="n-topic"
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
            <label htmlFor="n-content" className="block text-xs font-medium mb-1.5">
              Isi catatan
            </label>
            <textarea
              id="n-content"
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Tulis rumus, ringkasan konsep, atau langkah strategis..."
              className="input-control py-2.5 h-auto"
              required
            />
          </div>

          <div>
            <label htmlFor="n-tags" className="block text-xs font-medium mb-1.5">
              Tag (pisahkan dengan koma)
            </label>
            <input
              id="n-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="rumus, cepat, aritmetika"
              className="input-control"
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
              Simpan catatan
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Hapus catatan ini?"
        message="Catatan akan dihapus secara permanen."
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) deleteNote(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
