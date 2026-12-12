"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { pesanError, toApiError } from "@/lib/helpers";
import type {
  BoardDetail,
  Col,
  MeResponse,
  MoveResponse,
  Task,
} from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";
import TaskPanel from "@/components/TaskPanel";

// kolom tujuan pindah lewat dropdown.
// butuh_bantuan sengaja tidak ada: pakai tombol Lempar / Tangkap.
const PINDAH_KE: { key: Col; label: string }[] = [
  { key: "ide", label: "Ide" },
  { key: "dikerjain", label: "Dikerjain" },
  { key: "review", label: "Review" },
  { key: "beres", label: "Beres" },
];

export default function KanbanPage() {
  const { slug, boardId } = useParams<{ slug: string; boardId: string }>();

  const [data, setData] = useState<BoardDetail | null>(null);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);

  // form tugas baru
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [size, setSize] = useState<"S" | "M" | "L">("M");
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const myRole =
    me?.memberships.find((m) => m.org.slug === slug)?.role ?? null;
  const canEdit = myRole !== null && myRole !== "viewer";
  const canDelete = myRole === "owner" || myRole === "admin";

  const load = useCallback(async () => {
    try {
      const res = await api<BoardDetail>(`/o/${slug}/boards/${boardId}`);
      setData(res);
      setError(null);
    } catch (err) {
      setData(null);
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  }, [slug, boardId]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  useEffect(() => {
    api<MeResponse>("/auth/me")
      .then(setMe)
      .catch(() => {});
  }, []);

  // tampilkan hasil XP dari balasan /move atau /catch
  function tampilkanXp(res: MoveResponse) {
    if (!res.xp || !me) return;
    const poin = res.xp.awards
      .filter((a) => a.userId === me.user.id)
      .reduce((sum, a) => sum + a.points, 0);
    const bagian: string[] = [];
    if (poin !== 0) bagian.push(`${poin > 0 ? "+" : ""}${poin} XP`);
    if (res.xp.me.leveledUp) bagian.push(`Naik level: ${res.xp.me.level}!`);
    if (res.xp.me.newBadges.length > 0)
      bagian.push(`Badge baru: ${res.xp.me.newBadges.join(", ")}`);
    if (bagian.length > 0) setNotice(bagian.join(" · "));
  }

  async function jalankan(taskId: string, fn: () => Promise<void>) {
    setActionError("");
    setNotice("");
    setBusyId(taskId);
    try {
      await fn();
      await load();
    } catch (err) {
      setActionError(pesanError(err));
    } finally {
      setBusyId(null);
    }
  }

  function pindah(t: Task, col: Col) {
    if (col === t.col || !data) return;
    const tujuan = data.columns.find((c) => c.key === col);
    const position = tujuan ? tujuan.tasks.length : 0; // taruh paling bawah
    jalankan(t.id, async () => {
      const res = await api<MoveResponse>(`/o/${slug}/tasks/${t.id}/move`, {
        method: "POST",
        body: { col, position },
      });
      tampilkanXp(res);
    });
  }

  function lempar(t: Task) {
    const note = window.prompt(
      "Catatan buat tim (opsional), misalnya kenapa butuh bantuan:",
      ""
    );
    if (note === null) return; // dibatalkan
    jalankan(t.id, async () => {
      await api<Task>(`/o/${slug}/tasks/${t.id}/throw`, {
        method: "POST",
        body: note.trim() ? { note: note.trim() } : {},
      });
      setNotice("Tugas dilempar ke kolom Butuh Bantuan.");
    });
  }

  function tangkap(t: Task) {
    jalankan(t.id, async () => {
      const res = await api<MoveResponse>(`/o/${slug}/tasks/${t.id}/catch`, {
        method: "POST",
      });
      tampilkanXp(res);
    });
  }

  function hapus(t: Task) {
    if (!window.confirm(`Hapus tugas "${t.title}"?`)) return;
    jalankan(t.id, async () => {
      await api<void>(`/o/${slug}/tasks/${t.id}`, { method: "DELETE" });
    });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        title: title.trim(),
        size,
        col: "ide",
      };
      if (description.trim()) body.description = description.trim();
      if (assigneeId) body.assigneeId = assigneeId;
      if (dueDate) body.dueDate = dueDate;

      await api<Task>(`/o/${slug}/boards/${boardId}/tasks`, {
        method: "POST",
        body,
      });

      setTitle("");
      setDescription("");
      setSize("M");
      setAssigneeId("");
      setDueDate("");
      setFormOpen(false);
      await load();
    } catch (err) {
      setFormError(pesanError(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p>Memuat...</p>;
  if (error?.status === 404) return <TidakDitemukan />;
  if (error) return <p className="text-red-600">{error.message}</p>;
  if (!data) return null;

  const { board, columns, members } = data;

  return (
    <div className="space-y-4">
      <Link href={`/o/${slug}/boards`} className="text-sm underline">
        ← Semua board
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">{board.name}</h1>
          {board.eventName && (
            <p className="text-sm text-gray-600">
              {board.eventName}
              {board.eventDate && ` · ${board.eventDate}`}
              {board.daysLeft !== null &&
                ` · ${
                  board.daysLeft > 0
                    ? `${board.daysLeft} hari lagi`
                    : board.daysLeft === 0
                    ? "hari ini"
                    : "sudah lewat"
                }`}
            </p>
          )}
          {board.panicMode && (
            <p className="mt-1 inline-block rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">
              Mode Panik aktif
            </p>
          )}
        </div>

        {canEdit && (
          <button
            onClick={() => {
              setFormOpen((v) => !v);
              setFormError("");
            }}
            className="rounded bg-black px-3 py-1 text-sm text-white"
          >
            {formOpen ? "Tutup" : "Tambah tugas"}
          </button>
        )}
      </div>

      {myRole === "viewer" && (
        <p className="text-sm text-gray-600">
          Kamu Pembina, jadi hanya bisa melihat papan ini.
        </p>
      )}

      {notice && (
        <p className="rounded border border-green-300 bg-green-50 p-2 text-sm">
          {notice}
        </p>
      )}
      {actionError && (
        <p className="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">
          {actionError}
        </p>
      )}

      {/* form tugas baru */}
      {formOpen && (
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-xl border p-4"
        >
          <h2 className="font-semibold">Tugas baru</h2>

          <div className="space-y-1">
            <label className="text-sm">Judul</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Desain poster utama"
              className="w-full rounded border p-2"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm">Deskripsi (opsional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded border p-2"
              rows={2}
            />
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1">
              <label className="text-sm">Ukuran</label>
              <select
                value={size}
                onChange={(e) => setSize(e.target.value as "S" | "M" | "L")}
                className="w-full rounded border p-2"
              >
                <option value="S">S (kecil, 10 XP)</option>
                <option value="M">M (sedang, 25 XP)</option>
                <option value="L">L (besar, 50 XP)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-sm">Pemilik (opsional)</label>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full rounded border p-2"
              >
                <option value="">Belum ada pemilik</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-sm">Deadline (opsional)</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded border p-2"
              />
            </div>
          </div>

          {formError && <p className="text-sm text-red-600">{formError}</p>}

          <button
            type="submit"
            disabled={saving}
            className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : "Simpan tugas"}
          </button>
        </form>
      )}

      {/* papan */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {columns.map((c) => (
          <section
            key={c.key}
            className="w-72 shrink-0 space-y-2 rounded-xl border bg-gray-50 p-3"
          >
            <h2 className="flex items-center justify-between font-semibold">
              {c.label}
              <span className="text-xs font-normal text-gray-600">
                {c.tasks.length}
              </span>
            </h2>

            {c.tasks.length === 0 && (
              <p className="text-xs text-gray-500">Kosong.</p>
            )}

            {c.tasks.map((t) => (
              <article
                key={t.id}
                className={`space-y-2 rounded-lg border bg-white p-3 text-sm ${
                  busyId === t.id ? "opacity-50" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    onClick={() => setOpenTaskId(t.id)}
                    className="text-left font-medium hover:underline"
                  >
                    {t.hot && "🔥 "}
                    {t.title}
                  </button>
                  <span className="rounded bg-gray-100 px-1.5 text-xs">
                    {t.size}
                  </span>
                </div>

                {t.description && (
                  <p className="text-xs text-gray-600">{t.description}</p>
                )}

                <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
                  {t.assignee ? (
                    <span className="flex items-center gap-1">
                      <span
                        className="inline-block h-4 w-4 rounded-full"
                        style={{ backgroundColor: t.assignee.avatarColor }}
                      />
                      {t.assignee.displayName}
                    </span>
                  ) : (
                    <span>Belum ada pemilik</span>
                  )}
                  {t.dueDate && (
                    <span className={t.late ? "font-semibold text-red-600" : ""}>
                      {t.late ? "Telat · " : ""}
                      {t.dueDate}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    onClick={() => setOpenTaskId(t.id)}
                    className="text-xs underline"
                  >
                    Detail
                  </button>

                  {canEdit && (
                    <>
                      {t.col === "butuh_bantuan" ? (
                        <button
                          onClick={() => tangkap(t)}
                          disabled={busyId === t.id}
                          className="rounded bg-black px-2 py-1 text-xs text-white"
                        >
                          Tangkap
                        </button>
                      ) : (
                        <select
                          value={t.col}
                          onChange={(e) => pindah(t, e.target.value as Col)}
                          disabled={busyId === t.id}
                          className="rounded border p-1 text-xs"
                        >
                          {PINDAH_KE.map((o) => (
                            <option key={o.key} value={o.key}>
                              {o.key === t.col
                                ? `Di: ${o.label}`
                                : `Pindah ke ${o.label}`}
                            </option>
                          ))}
                        </select>
                      )}

                      {t.col !== "butuh_bantuan" && t.col !== "beres" && (
                        <button
                          onClick={() => lempar(t)}
                          disabled={busyId === t.id}
                          className="text-xs underline"
                        >
                          Lempar
                        </button>
                      )}

                      {canDelete && (
                        <button
                          onClick={() => hapus(t)}
                          disabled={busyId === t.id}
                          className="ml-auto text-xs text-red-600 underline"
                        >
                          Hapus
                        </button>
                      )}
                    </>
                  )}
                </div>
              </article>
            ))}
          </section>
        ))}
      </div>

      {openTaskId && (
        <TaskPanel
          slug={slug}
          taskId={openTaskId}
          members={members}
          myUserId={me?.user.id ?? null}
          canEdit={canEdit}
          onClose={() => setOpenTaskId(null)}
          onChanged={load}
        />
      )}
    </div>
  );
}