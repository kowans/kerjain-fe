"use client";

import { useCallback, useEffect, useState } from "react";
import GuestLinkPanel from "@/components/GuestLinkPanel";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import {
  formatTanggal,
  labelHari,
  pesanError,
  toApiError,
} from "@/lib/helpers";
import { KotakError, Memuat, Pesan } from "@/components/Status";
import Avatar from "@/components/Avatar";
import type {
  BoardDetail,
  Col,
  Features,
  MeResponse,
  MoveResponse,
  SettingsResponse,
  Task,
} from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";
import TaskPanel from "@/components/TaskPanel";
import Dialog from "@/components/Dialog";

// teks saat kolom kosong, biar tidak sekadar "kosong"
const KOSONG: Record<Col, string> = {
  ide: "Belum ada ide. Tambah tugas baru, nanti masuk ke sini dulu.",
  dikerjain: "Belum ada yang lagi dikerjain.",
  review: "Belum ada yang perlu dicek.",
  beres: "Belum ada yang beres. Semangat!",
  butuh_bantuan: "Aman, belum ada yang minta tolong.",
};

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
  const [dialog, setDialog] = useState<{
    kind: "lempar" | "hapus";
    task: Task;
    } | null>(null);
  const [note, setNote] = useState("");

  // form tugas baru
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [size, setSize] = useState<"S" | "M" | "L">("M");
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [features, setFeatures] = useState<Features | null>(null);
  const [guestOpen, setGuestOpen] = useState(false);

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

  useEffect(() => {
    if (!canDelete) return;
    api<SettingsResponse>(`/o/${slug}/settings`)
      .then((s) => setFeatures(s.plan.features))
      .catch(() => {});
  }, [slug, canDelete]);

  // tampilkan hasil XP dari balasan /move atau /catch
  function tampilkanXp(res: MoveResponse) {
    if (!res.xp || !me) return;
    const poin = res.xp.awards
      .filter((a) => a.userId === me.user.id)
      .reduce((sum, a) => sum + a.points, 0);
    const bagian: string[] = [];
    if (poin > 0) bagian.push(`Mantap, kamu dapat +${poin} XP!`);
    if (poin < 0) bagian.push(`XP kamu berkurang ${-poin}.`);
    if (res.xp.me.leveledUp)
      bagian.push(`Selamat, sekarang kamu ${res.xp.me.level}!`);
    if (res.xp.me.newBadges.length > 0)
      bagian.push(`Badge baru: ${res.xp.me.newBadges.join(", ")}.`);
    if (bagian.length > 0) setNotice(bagian.join(" "));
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
  setNote("");
  setDialog({ kind: "lempar", task: t });
}

  function konfirmasiLempar() {
    if (!dialog) return;
    const t = dialog.task;
    const catatan = note.trim();
    setDialog(null);
    jalankan(t.id, async () => {
        await api<Task>(`/o/${slug}/tasks/${t.id}/throw`, {
        method: "POST",
        body: catatan ? { note: catatan } : {},
        });
        setNotice(
          `"${t.title}" sekarang ada di kolom Butuh Bantuan. Semoga cepat ada yang ambil, ya.`
        );
    });
  }

  function tangkap(t: Task) {
    jalankan(t.id, async () => {
      const res = await api<MoveResponse>(`/o/${slug}/tasks/${t.id}/catch`, {
        method: "POST",
      });
      setNotice(`Makasih sudah bantu! "${t.title}" sekarang jadi tugasmu.`);
      tampilkanXp(res);
    });
  }

  function hapus(t: Task) {
  setDialog({ kind: "hapus", task: t });
  }

  function konfirmasiHapus() {
    if (!dialog) return;
    const t = dialog.task;
    setDialog(null);
    jalankan(t.id, async () => {
        await api<void>(`/o/${slug}/tasks/${t.id}`, { method: "DELETE" });
        setNotice(`"${t.title}" sudah dihapus.`);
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
      setNotice(`"${body.title}" ditambahkan ke kolom Ide.`);
      await load();
    } catch (err) {
      setFormError(pesanError(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Memuat teks="Menyiapkan papan..." />;
  if (error?.status === 404) return <TidakDitemukan />;
  if (error)
    return (
      <KotakError
        pesan={error.message}
        onRetry={() => {
          setLoading(true);
          load();
        }}
      />
    );
  if (!data) return null;

  const { board, columns, members } = data;

  const panic = board.panicMode;
  const sembunyikanBeres = panic && !showDone;
  const kolomTampil = sembunyikanBeres
    ? columns.filter((c) => c.key !== "beres")
    : columns;
  const jumlahBeres = columns.find((c) => c.key === "beres")?.tasks.length ?? 0;

  return (
    <div className="space-y-6">
      <Link
        href={`/o/${slug}/boards`}
        className="btn btn-ghost btn-sm -ml-3"
      >
        ← Semua board
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
            <h1 className="text-3xl font-extrabold">{board.name}</h1>
            {board.eventName && (
            <p className="text-sm text-[var(--mute)]">
                {board.eventName}
                {board.eventDate && ` · ${formatTanggal(board.eventDate)}`}
                {board.daysLeft !== null &&
                  ` · ${labelHari(board.daysLeft)?.toLowerCase()}`}
            </p>
            )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
            {board.recapAvailable && (
              <Link
                href={`/o/${slug}/boards/${boardId}/rekap`}
                className="btn btn-outline"
              >
                Lihat rekap
              </Link>
            )}
            {canDelete && features?.guest && (
              <button
                onClick={() => setGuestOpen((v) => !v)}
                className="btn btn-outline"
              >
                {guestOpen ? "Tutup link tamu" : "Bagikan ke pembina"}
              </button>
            )}
            {canEdit && (
            <button
                onClick={() => {
                setFormOpen((v) => !v);
                setFormError("");
                }}
                className={formOpen ? "btn btn-outline" : "btn"}
            >
                {formOpen ? "Batal" : "+ Tambah tugas"}
            </button>
            )}
        </div>
        </div>

      {panic && (
        <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--wine)] px-5 py-4 text-white"
        >
            <div>
            <p className="font-[family-name:var(--font-display)] text-lg font-extrabold">
                Mode Panik
                {board.daysLeft !== null && board.daysLeft > 0 && ` · H-${board.daysLeft}`}
                {board.daysLeft === 0 && " · Hari H"}
            </p>
            <p className="text-sm text-[#f1d9dd]">
                {sembunyikanBeres
                ? `Acaranya sudah dekat, jadi yang tampil cuma tugas yang belum beres. ${jumlahBeres} tugas beres disembunyikan dulu.`
                : "Semua tugas ditampilkan, termasuk yang sudah beres."}
            </p>
            </div>
            <button
            onClick={() => setShowDone((v) => !v)}
            className="btn btn-sm bg-white text-[var(--ink)] hover:bg-[var(--soft)]"
            >
            {showDone ? "Sembunyikan yang beres" : "Tampilkan yang beres"}
            </button>
        </div>
        )}

      {myRole === "viewer" && (
        <p className="text-sm text-[var(--mute)]">
          Kamu masuk sebagai Pembina, jadi papan ini hanya bisa dilihat.
          Klik judul tugas untuk melihat detailnya.
        </p>
      )}

      {notice && (
        <Pesan jenis="ok" onTutup={() => setNotice("")}>
          {notice}
        </Pesan>
      )}
      {actionError && (
        <Pesan jenis="error" onTutup={() => setActionError("")}>
          {actionError}
        </Pesan>
      )}
      {guestOpen && features?.guest && (
        <GuestLinkPanel slug={slug} boardId={boardId} />
      )}

      {/* form tugas baru */}
      {formOpen && (
        <form onSubmit={handleCreate} className="card space-y-4">
          <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
            Tugas baru
          </h2>

          <div className="space-y-1">
            <label htmlFor="tugas-judul" className="text-sm font-medium">
              Judul
            </label>
            <input
              id="tugas-judul"
              autoFocus
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Desain poster utama"
              className="w-full"
              required
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="tugas-deskripsi" className="text-sm font-medium">
              Deskripsi{" "}
              <span className="font-normal text-[var(--mute)]">(boleh dikosongkan)</span>
            </label>
            <textarea
              id="tugas-deskripsi"
              placeholder="Detail, link referensi, atau catatan buat PJ"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full"
              rows={2}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="tugas-ukuran" className="text-sm font-medium">
                Ukuran
              </label>
              <select
                id="tugas-ukuran"
                value={size}
                onChange={(e) => setSize(e.target.value as "S" | "M" | "L")}
                className="w-full"
              >
                <option value="S">S, ringan (10 XP)</option>
                <option value="M">M, sedang (25 XP)</option>
                <option value="L">L, berat (50 XP)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="tugas-pj" className="text-sm font-medium">
                PJ <span className="font-normal text-[var(--mute)]">(boleh nanti)</span>
              </label>
              <select
                id="tugas-pj"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full"
              >
                <option value="">Belum ada PJ</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName}
                    {m.id === me?.user.id ? " (kamu)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="tugas-deadline" className="text-sm font-medium">
                Deadline <span className="font-normal text-[var(--mute)]">(boleh dikosongkan)</span>
              </label>
              <input
                id="tugas-deadline"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full"
              />
            </div>
          </div>

          {formError && <Pesan jenis="error">{formError}</Pesan>}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={saving} className="btn disabled:opacity-50">
              {saving ? "Menyimpan..." : "Tambah tugas"}
            </button>
            <span className="text-xs text-[var(--mute)]">
              Tugas baru otomatis masuk ke kolom Ide.
            </span>
          </div>
        </form>
      )}

      {/* papan: kolom membagi lebar layar rata, bisa digeser kalau kolomnya banyak */}
      <div className="grid auto-cols-[minmax(272px,1fr)] grid-flow-col gap-5 overflow-x-auto pb-4">
        {kolomTampil.map((c) => (
            <section
                key={c.key}
                className={`min-h-[240px] space-y-3 rounded-xl p-3 ${
                panic ? "bg-[#f3d9dd]" : "bg-[var(--soft)]"
                }`}
            >
            <h2 className="flex items-center justify-between px-1 font-[family-name:var(--font-body)] text-sm font-bold">
              {c.label}
              <span
                className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-[var(--mute)]"
                aria-label={`${c.tasks.length} tugas`}
              >
                {c.tasks.length}
              </span>
            </h2>

            {c.tasks.length === 0 && (
              <p className="rounded-lg border border-dashed border-[#c9bcb6] p-4 text-center text-xs text-[var(--mute)]">
                {KOSONG[c.key] ?? "Belum ada tugas."}
              </p>
            )}

            {c.tasks.map((t) => (
              <article
                key={t.id}
                className={`rounded-lg border border-[var(--line)] bg-white p-4 text-sm shadow-sm ${
                  busyId === t.id ? "opacity-50" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    onClick={() => setOpenTaskId(t.id)}
                    className="text-left font-semibold leading-snug hover:text-[var(--wine)]"
                  >
                    {t.title}
                  </button>
                  <span
                    className="shrink-0 rounded-md border border-[var(--ink)] px-1.5 text-xs font-bold"
                    title={`Ukuran ${t.size}`}
                    aria-label={`Ukuran ${t.size}`}
                  >
                    {t.size}
                  </span>
                </div>

                {(t.hot || t.late) && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {t.hot && <span className="chip chip-hot">Segera</span>}
                    {t.late && <span className="chip chip-hot">Telat</span>}
                  </div>
                )}

                {t.description && (
                  <p className="mt-2 text-xs leading-relaxed text-[var(--mute)]">
                    {t.description}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--mute)]">
                  {t.assignee ? (
                    <span className="flex items-center gap-1.5">
                      <Avatar name={t.assignee.displayName} color={t.assignee.avatarColor} size="sm" />
                      {t.assignee.displayName}
                    </span>
                  ) : (
                    <span>Belum ada PJ</span>
                  )}
                  {t.dueDate && (
                    <span className={t.late ? "font-semibold text-[#a3262f]" : ""}>
                      Deadline {formatTanggal(t.dueDate)}
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-2 border-t border-[var(--line)] pt-3">
                  {canEdit &&
                    (t.col === "butuh_bantuan" ? (
                      <button
                        onClick={() => tangkap(t)}
                        disabled={busyId === t.id}
                        className="btn btn-sm w-full disabled:opacity-50"
                      >
                        Ambil alih tugas ini
                      </button>
                    ) : (
                      <select
                        value={t.col}
                        onChange={(e) => pindah(t, e.target.value as Col)}
                        disabled={busyId === t.id}
                        aria-label={`Pindahkan "${t.title}"`}
                        className="h-8 w-full border border-[#c9bcb6] px-2 py-0 text-xs"
                      >
                        {PINDAH_KE.map((o) => (
                          <option key={o.key} value={o.key}>
                            {o.key === t.col
                              ? `Sekarang di ${o.label}`
                              : `Pindah ke ${o.label}`}
                          </option>
                        ))}
                      </select>
                    ))}

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setOpenTaskId(t.id)}
                      className="btn btn-outline btn-sm"
                    >
                      Detail
                    </button>

                    {canEdit &&
                      t.col !== "butuh_bantuan" &&
                      t.col !== "beres" && (
                        <button
                          onClick={() => lempar(t)}
                          disabled={busyId === t.id}
                          className="btn btn-ghost btn-sm whitespace-nowrap px-2 disabled:opacity-50"
                          title="Pindahkan ke kolom Butuh Bantuan"
                        >
                          Minta tolong
                        </button>
                      )}

                    {canEdit && canDelete && (
                      <button
                        onClick={() => hapus(t)}
                        disabled={busyId === t.id}
                        className="btn btn-danger btn-sm ml-auto disabled:opacity-50"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </section>
        ))}
      </div>

      <Dialog
        open={dialog?.kind === "lempar"}
        title="Minta bantuan teman?"
        confirmLabel="Lempar ke Butuh Bantuan"
        onConfirm={konfirmasiLempar}
        onCancel={() => setDialog(null)}
        >
        <p className="mb-3 text-[var(--mute)]">
            &ldquo;{dialog?.task.title}&rdquo; akan dipindah ke kolom Butuh
            Bantuan. Teman yang lagi longgar bisa mengambil alih tugas ini.
        </p>
        <label htmlFor="catatan-lempar" className="mb-1 block font-medium">
            Catatan buat tim{" "}
            <span className="font-normal text-[var(--mute)]">(boleh dikosongkan)</span>
        </label>
        <input
            id="catatan-lempar"
            autoFocus
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => {
            if (e.key === "Enter") konfirmasiLempar();
            }}
            placeholder="Misalnya: lagi UTS, butuh yang bisa desain"
            className="w-full"
        />
        </Dialog>

        <Dialog
        open={dialog?.kind === "hapus"}
        title="Hapus tugas ini?"
        confirmLabel="Ya, hapus"
        danger
        onConfirm={konfirmasiHapus}
        onCancel={() => setDialog(null)}
        >
        <p className="text-[var(--mute)]">
            &ldquo;{dialog?.task.title}&rdquo; akan dihapus permanen dan
            tidak bisa dikembalikan.
        </p>
        </Dialog>

      {openTaskId && (
        <TaskPanel
          slug={slug}
          taskId={openTaskId}
          members={members}
          myUserId={me?.user.id ?? null}
          canEdit={canEdit}
          onClose={() => setOpenTaskId(null)}
          onChanged={() => {
            load();
            setNotice("Perubahan tugas sudah disimpan.");
            }}
        />
      )}
    </div>
  );
}