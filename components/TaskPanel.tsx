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
        onChanged();
        onClose();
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
    <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-[rgba(42,16,23,0.4)] p-4"
        onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Detail tugas"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* header panel, tetap terlihat saat isi digulir */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--line)] bg-white px-6 py-4">
          <h2 className="text-xl font-extrabold">Detail tugas</h2>
          <button onClick={onClose} className="btn btn-outline btn-sm">
            Tutup
          </button>
        </div>

        <div className="space-y-6 px-6 py-6">
          {loading && <p className="text-[var(--mute)]">Memuat...</p>}
          {loadError && <p className="text-[#a3262f]">{loadError}</p>}

          {task && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip">
                  {COL_LABEL[task.col] ?? task.col}
                </span>
                {task.late && <span className="chip chip-hot">Telat</span>}
                {task.hot && <span className="chip chip-hot">Segera</span>}
              </div>

              {/* edit tugas */}
              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Judul</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    disabled={!canEdit}
                    className="w-full disabled:bg-[var(--soft)]"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium">Deskripsi</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={!canEdit}
                    rows={3}
                    className="w-full disabled:bg-[var(--soft)]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Ukuran</label>
                    <select
                      value={size}
                      onChange={(e) =>
                        setSize(e.target.value as "S" | "M" | "L")
                      }
                      disabled={!canEdit}
                      className="w-full disabled:bg-[var(--soft)]"
                    >
                      <option value="S">S (10 XP)</option>
                      <option value="M">M (25 XP)</option>
                      <option value="L">L (50 XP)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-sm font-medium">Deadline</label>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      disabled={!canEdit}
                      className="w-full disabled:bg-[var(--soft)]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium">Pemilik</label>
                  <select
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    disabled={!canEdit}
                    className="w-full disabled:bg-[var(--soft)]"
                  >
                    <option value="">Belum ada pemilik</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName}
                      </option>
                    ))}
                  </select>
                </div>

                {saveMsg && (
                  <p className="text-sm font-medium text-[var(--ok-text)]">
                    {saveMsg}
                  </p>
                )}
                {saveError && (
                  <p className="text-sm font-medium text-[#a3262f]">
                    {saveError}
                  </p>
                )}

                {canEdit ? (
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn disabled:opacity-50"
                  >
                    {saving ? "Menyimpan..." : "Simpan perubahan"}
                  </button>
                ) : (
                  <p className="text-sm text-[var(--mute)]">
                    Kamu Pembina, jadi hanya bisa melihat.
                  </p>
                )}
              </form>

              {/* colek */}
              <section className="space-y-3 rounded-xl bg-[var(--soft)] p-4">
                <h3 className="font-[family-name:var(--font-body)] text-base font-bold">
                  Colek pemilik
                </h3>
                {bisaColek ? (
                  <>
                    <p className="text-xs text-[var(--mute)]">
                      Sudah dicolek {task.nudgesToday} kali hari ini (maksimal 3
                      per kartu).
                    </p>
                    <input
                      type="text"
                      value={nudgeMessage}
                      onChange={(e) => setNudgeMessage(e.target.value)}
                      placeholder="Pesan (kosongkan untuk pesan acak)"
                      className="w-full text-sm"
                    />
                    {nudgeMsg && (
                      <p className="text-sm font-medium text-[var(--ok-text)]">
                        {nudgeMsg}
                      </p>
                    )}
                    {nudgeError && (
                      <p className="text-sm font-medium text-[#a3262f]">
                        {nudgeError}
                      </p>
                    )}
                    <button
                      onClick={handleNudge}
                      disabled={nudging}
                      className="btn btn-outline disabled:opacity-50"
                    >
                      {nudging ? "Mengirim..." : "Colek"}
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-[var(--mute)]">
                    Colek hanya untuk kartu yang punya pemilik lain dan belum
                    beres.
                  </p>
                )}
              </section>

              {/* riwayat */}
              <section className="space-y-3">
                <h3 className="font-[family-name:var(--font-body)] text-base font-bold">
                  Riwayat kartu
                </h3>
                {task.history.length === 0 ? (
                  <p className="text-sm text-[var(--mute)]">
                    Belum ada riwayat.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {task.history.map((h, i) => {
                      const detail = ringkas(h);
                      return (
                        <li
                          key={h.id ?? i}
                          className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs"
                        >
                          <div className="flex justify-between gap-2">
                            <span className="font-semibold">
                              {ACTION_LABEL[h.action] ?? h.action}
                            </span>
                            <span className="text-[var(--mute)]">
                              {formatWaktu(h.createdAt)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[var(--mute)]">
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
        </div>
      </aside>
    </div>
  );
}