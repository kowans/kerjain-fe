"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { ACTION_LABEL, formatWaktu, pesanError, ringkas } from "@/lib/helpers";
import type { BoardMember, NudgeResponse, Task, TaskDetail } from "@/lib/types";

type Props = {
  slug: string;
  taskId: string;
  members: BoardMember[];
  myUserId: string | null;
  canEdit: boolean;
  onClose: () => void;
  onChanged: () => void;
};

const COL_LABEL: Record<string, string> = {
  ide: "Ide",
  dikerjain: "Dikerjain",
  review: "Review",
  beres: "Beres",
  butuh_bantuan: "Butuh Bantuan",
};

export default function TaskPanel({
  slug,
  taskId,
  members,
  myUserId,
  canEdit,
  onClose,
  onChanged,
}: Props) {
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // form edit
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [size, setSize] = useState<"S" | "M" | "L">("M");
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [saveError, setSaveError] = useState("");

  // colek
  const [nudgeMessage, setNudgeMessage] = useState("");
  const [nudging, setNudging] = useState(false);
  const [nudgeMsg, setNudgeMsg] = useState("");
  const [nudgeError, setNudgeError] = useState("");

  const load = useCallback(async () => {
    try {
      const t = await api<TaskDetail>(`/o/${slug}/tasks/${taskId}`);
      setTask(t);
      setTitle(t.title);
      setDescription(t.description ?? "");
      setSize(t.size);
      setAssigneeId(t.assignee?.id ?? "");
      setDueDate(t.dueDate ?? "");
      setLoadError("");
    } catch (err) {
      setLoadError(pesanError(err));
    } finally {
      setLoading(false);
    }
  }, [slug, taskId]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  // tutup dengan tombol Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!task) return;
    setSaveMsg("");
    setSaveError("");

    // kirim hanya field yang berubah
    const body: Record<string, unknown> = {};
    if (title.trim() !== task.title) body.title = title.trim();
    if ((description.trim() || null) !== task.description)
      body.description = description.trim() || null;
    if (size !== task.size) body.size = size;
    if ((assigneeId || null) !== (task.assignee?.id ?? null))
      body.assigneeId = assigneeId || null;
    if ((dueDate || null) !== task.dueDate) body.dueDate = dueDate || null;

    if (Object.keys(body).length === 0) {
      setSaveMsg("Tidak ada perubahan.");
      return;
    }

    setSaving(true);
    try {
      await api<Task>(`/o/${slug}/tasks/${taskId}`, { method: "PATCH", body });
      setSaveMsg("Perubahan disimpan.");
      await load();
      onChanged();
    } catch (err) {
      setSaveError(pesanError(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleNudge() {
    setNudgeMsg("");
    setNudgeError("");
    setNudging(true);
    try {
      // pesan kosong = server memilih pesan acak
      const res = await api<NudgeResponse>(`/o/${slug}/tasks/${taskId}/nudge`, {
        method: "POST",
        body: { message: nudgeMessage.trim() },
      });
      setNudgeMsg(
        `Colekan terkirim ke ${res.to.displayName}. Sisa colek hari ini: ${res.remainingToday}.`
      );
      setNudgeMessage("");
      await load();
    } catch (err) {
      // termasuk NUDGE_LIMIT (maksimal 3 per kartu per hari)
      setNudgeError(pesanError(err));
    } finally {
      setNudging(false);
    }
  }

  const bisaColek =
    !!task &&
    !!task.assignee &&
    task.col !== "beres" &&
    task.assignee.id !== myUserId;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/30" onClick={onClose}>
      <aside
        className="h-full w-full max-w-md space-y-4 overflow-y-auto bg-white p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Detail tugas</h2>
          <button onClick={onClose} className="text-sm underline">
            Tutup
          </button>
        </div>

        {loading && <p>Memuat...</p>}
        {loadError && <p className="text-red-600">{loadError}</p>}

        {task && (
          <>
            <p className="text-xs text-gray-600">
              Kolom: {COL_LABEL[task.col] ?? task.col}
              {task.late && " · Telat"}
              {task.hot && " · 🔥 Mendesak"}
            </p>

            {/* edit tugas */}
            <form onSubmit={handleSave} className="space-y-3">
              <div className="space-y-1">
                <label className="text-sm">Judul</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={!canEdit}
                  className="w-full rounded border p-2 disabled:bg-gray-50"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm">Deskripsi</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={!canEdit}
                  rows={3}
                  className="w-full rounded border p-2 disabled:bg-gray-50"
                />
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-sm">Ukuran</label>
                  <select
                    value={size}
                    onChange={(e) => setSize(e.target.value as "S" | "M" | "L")}
                    disabled={!canEdit}
                    className="w-full rounded border p-2 disabled:bg-gray-50"
                  >
                    <option value="S">S (10 XP)</option>
                    <option value="M">M (25 XP)</option>
                    <option value="L">L (50 XP)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-sm">Deadline</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    disabled={!canEdit}
                    className="w-full rounded border p-2 disabled:bg-gray-50"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm">Pemilik</label>
                <select
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  disabled={!canEdit}
                  className="w-full rounded border p-2 disabled:bg-gray-50"
                >
                  <option value="">Belum ada pemilik</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.displayName}
                    </option>
                  ))}
                </select>
              </div>

              {saveMsg && <p className="text-sm text-green-700">{saveMsg}</p>}
              {saveError && <p className="text-sm text-red-600">{saveError}</p>}

              {canEdit ? (
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan perubahan"}
                </button>
              ) : (
                <p className="text-xs text-gray-600">
                  Kamu Pembina, jadi hanya bisa melihat.
                </p>
              )}
            </form>

            {/* colek */}
            <section className="space-y-2 rounded-xl border p-3">
              <h3 className="font-semibold">Colek pemilik</h3>
              {bisaColek ? (
                <>
                  <p className="text-xs text-gray-600">
                    Sudah dicolek {task.nudgesToday} kali hari ini (maksimal 3
                    per kartu).
                  </p>
                  <input
                    type="text"
                    value={nudgeMessage}
                    onChange={(e) => setNudgeMessage(e.target.value)}
                    placeholder="Pesan (kosongkan untuk pesan acak)"
                    className="w-full rounded border p-2 text-sm"
                  />
                  {nudgeMsg && (
                    <p className="text-sm text-green-700">{nudgeMsg}</p>
                  )}
                  {nudgeError && (
                    <p className="text-sm text-red-600">{nudgeError}</p>
                  )}
                  <button
                    onClick={handleNudge}
                    disabled={nudging}
                    className="rounded border px-3 py-1 text-sm disabled:opacity-50"
                  >
                    {nudging ? "Mengirim..." : "Colek"}
                  </button>
                </>
              ) : (
                <p className="text-xs text-gray-600">
                  Colek hanya untuk kartu yang punya pemilik lain dan belum
                  beres.
                </p>
              )}
            </section>

            {/* riwayat */}
            <section className="space-y-2">
              <h3 className="font-semibold">Riwayat kartu</h3>
              {task.history.length === 0 ? (
                <p className="text-xs text-gray-600">Belum ada riwayat.</p>
              ) : (
                <ul className="space-y-2">
                  {task.history.map((h, i) => {
                    const detail = ringkas(h);
                    return (
                      <li
                        key={h.id ?? i}
                        className="rounded border p-2 text-xs"
                      >
                        <div className="flex justify-between gap-2">
                          <span className="font-medium">
                            {ACTION_LABEL[h.action] ?? h.action}
                          </span>
                          <span className="text-gray-600">
                            {formatWaktu(h.createdAt)}
                          </span>
                        </div>
                        <p className="text-gray-600">
                          {h.actor ? h.actor.displayName : "Sistem"}
                          {detail && ` · ${detail}`}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </aside>
    </div>
  );
}