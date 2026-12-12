"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  ACTION_LABEL,
  COL_LABEL,
  formatTanggal,
  formatWaktu,
  pesanError,
  ringkas,
} from "@/lib/helpers";
import { KotakError, Memuat } from "@/components/Status";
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

  // kunci scroll halaman selama panel terbuka
  useEffect(() => {
    const awal = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = awal;
    };
  }, []);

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
      setSaveMsg("Belum ada yang diubah.");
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
        res.remainingToday > 0
          ? `${res.to.displayName} sudah dicolek. Masih bisa ${res.remainingToday} kali lagi hari ini.`
          : `${res.to.displayName} sudah dicolek. Jatah colek kartu ini untuk hari ini sudah habis.`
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

  // alasan kenapa tombol colek tidak muncul, supaya tidak membingungkan
  let alasanTidakColek = "";
  if (task) {
    if (!task.assignee)
      alasanTidakColek =
        "Tugas ini belum ada PJ-nya, jadi belum ada yang bisa dicolek.";
    else if (task.col === "beres")
      alasanTidakColek = "Tugas ini sudah beres, tidak perlu dicolek lagi.";
    else if (task.assignee.id === myUserId)
      alasanTidakColek = "Ini tugasmu sendiri. Semangat!";
  }
  const bisaColek = !!task && alasanTidakColek === "";
  const jatahHabis = !!task && task.nudgesToday >= 3;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[rgba(42,16,23,0.4)] p-4"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="judul-panel-tugas"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* header panel, tetap terlihat saat isi digulir */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[var(--line)] bg-white px-6 py-4">
          <h2 id="judul-panel-tugas" className="min-w-0 truncate text-xl font-extrabold">
            {task ? task.title : "Detail tugas"}
          </h2>
          <button
            onClick={onClose}
            className="btn btn-outline btn-sm shrink-0"
            aria-label="Tutup detail tugas"
          >
            Tutup
          </button>
        </div>

        <div className="space-y-6 px-6 py-6">
          {loading && !task && <Memuat teks="Membuka tugas..." />}
          {loadError && (
            <KotakError
              pesan={loadError}
              onRetry={() => {
                setLoading(true);
                load();
              }}
            />
          )}

          {task && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip">
                  {COL_LABEL[task.col] ?? task.col}
                </span>
                {task.dueDate && (
                  <span className="chip">
                    Deadline {formatTanggal(task.dueDate)}
                  </span>
                )}
                {task.late && <span className="chip chip-hot">Telat</span>}
                {task.hot && <span className="chip chip-hot">Segera</span>}
              </div>

              {/* edit tugas */}
              <form onSubmit={handleSave} className="space-y-4">
                <div className="space-y-1">
                  <label htmlFor="tp-judul" className="text-sm font-medium">
                    Judul
                  </label>
                  <input
                    id="tp-judul"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    disabled={!canEdit}
                    className="w-full disabled:bg-[var(--soft)]"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="tp-deskripsi" className="text-sm font-medium">
                    Deskripsi
                  </label>
                  <textarea
                    id="tp-deskripsi"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={!canEdit}
                    rows={3}
                    placeholder={canEdit ? "Detail, link, atau catatan penting" : ""}
                    className="w-full disabled:bg-[var(--soft)]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label htmlFor="tp-ukuran" className="text-sm font-medium">
                      Ukuran
                    </label>
                    <select
                      id="tp-ukuran"
                      value={size}
                      onChange={(e) =>
                        setSize(e.target.value as "S" | "M" | "L")
                      }
                      disabled={!canEdit}
                      className="w-full disabled:bg-[var(--soft)]"
                    >
                      <option value="S">S, ringan (10 XP)</option>
                      <option value="M">M, sedang (25 XP)</option>
                      <option value="L">L, berat (50 XP)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="tp-deadline" className="text-sm font-medium">
                      Deadline
                    </label>
                    <input
                      id="tp-deadline"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      disabled={!canEdit}
                      className="w-full disabled:bg-[var(--soft)]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="tp-pj" className="text-sm font-medium">
                    Penanggung jawab (PJ)
                  </label>
                  <select
                    id="tp-pj"
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    disabled={!canEdit}
                    className="w-full disabled:bg-[var(--soft)]"
                  >
                    <option value="">Belum ada PJ</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName}
                        {m.id === myUserId ? " (kamu)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {saveMsg && (
                  <p role="status" className="text-sm font-medium text-[var(--mute)]">
                    {saveMsg}
                  </p>
                )}
                {saveError && (
                  <p role="alert" className="text-sm font-medium text-[#a3262f]">
                    {saveError}
                  </p>
                )}

                {canEdit ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="btn disabled:opacity-50"
                    >
                      {saving ? "Menyimpan..." : "Simpan perubahan"}
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="btn btn-ghost"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-[var(--mute)]">
                    Sebagai Pembina, kamu bisa melihat detail tugas ini tapi
                    tidak bisa mengubahnya.
                  </p>
                )}
              </form>

              {/* colek */}
              <section className="space-y-3 rounded-xl bg-[var(--soft)] p-4">
                <h3 className="font-[family-name:var(--font-body)] text-base font-bold">
                  {task.assignee && bisaColek
                    ? `Colek ${task.assignee.displayName}`
                    : "Colek PJ"}
                </h3>
                {bisaColek ? (
                  <>
                    <p className="text-xs text-[var(--mute)]">
                      Buat ngingetin dengan santai. Tiap kartu bisa dicolek
                      maksimal 3 kali sehari (hari ini sudah{" "}
                      {task.nudgesToday} kali).
                    </p>
                    <label htmlFor="tp-colek" className="sr-only">
                      Pesan colekan
                    </label>
                    <input
                      id="tp-colek"
                      type="text"
                      value={nudgeMessage}
                      onChange={(e) => setNudgeMessage(e.target.value)}
                      placeholder="Tulis pesan singkat, atau kosongkan biar dipilihkan pesan acak"
                      className="w-full text-sm"
                      maxLength={200}
                      disabled={jatahHabis}
                    />
                    {nudgeMsg && (
                      <p role="status" className="text-sm font-medium text-[var(--ok-text)]">
                        {nudgeMsg}
                      </p>
                    )}
                    {nudgeError && (
                      <p role="alert" className="text-sm font-medium text-[#a3262f]">
                        {nudgeError}
                      </p>
                    )}
                    <button
                      onClick={handleNudge}
                      disabled={nudging || jatahHabis}
                      className="btn btn-outline disabled:opacity-50"
                    >
                      {nudging
                        ? "Mengirim..."
                        : jatahHabis
                        ? "Jatah colek hari ini habis"
                        : "Kirim colekan"}
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-[var(--mute)]">{alasanTidakColek}</p>
                )}
              </section>

              {/* riwayat */}
              <section className="space-y-3">
                <h3 className="font-[family-name:var(--font-body)] text-base font-bold">
                  Riwayat
                </h3>
                {task.history.length === 0 ? (
                  <p className="text-sm text-[var(--mute)]">
                    Belum ada aktivitas di tugas ini.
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
                            <span className="shrink-0 text-[var(--mute)]">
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
