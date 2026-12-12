"use client";

import { useCallback, useEffect, useState } from "react";
import GuestLinkPanel from "@/components/GuestLinkPanel";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import {
  formatTanggal,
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
import MenuAksi, { type ItemMenu } from "@/components/MenuAksi";
import { useConfirm } from "@/components/useConfirm";

// teks saat kolom kosong, biar tidak sekadar "kosong"
const KOSONG: Record<Col, string> = {
  ide: "Belum ada ide. Tambah tugas baru, nanti masuk ke sini dulu.",
  dikerjain: "Belum ada yang lagi dikerjain.",
  review: "Belum ada yang perlu dicek.",
  beres: "Belum ada yang beres. Semangat!",
  butuh_bantuan: "Aman, belum ada yang minta tolong.",
};

// kolom tujuan pindah lewat menu.
// butuh_bantuan sengaja tidak ada: pakai Minta tolong / Ambil alih.
const PINDAH_KE: { key: Col; label: string }[] = [
  { key: "ide", label: "Ide" },
  { key: "dikerjain", label: "Dikerjain" },
  { key: "review", label: "Review" },
  { key: "beres", label: "Beres" },
];

// warna penanda tiap kolom (garis atas kolom dan titik di menu)
const WARNA_KOLOM: Record<Col, string> = {
  ide: "var(--sky)",
  dikerjain: "var(--apricot)",
  review: "var(--mocha)",
  beres: "var(--calliste)",
  butuh_bantuan: "var(--wine)",
};

// langkah berikutnya untuk tombol geser cepat
const BERIKUTNYA: Partial<Record<Col, Col>> = {
  ide: "dikerjain",
  dikerjain: "review",
  review: "beres",
};

const LABEL_KOLOM: Record<Col, string> = {
  ide: "Ide",
  dikerjain: "Dikerjain",
  review: "Review",
  beres: "Beres",
  butuh_bantuan: "Butuh Bantuan",
};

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
  const { confirm, confirmDialog } = useConfirm();

  // drag and drop
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<{ col: Col; idx: number } | null>(null);
  const [xpFloat, setXpFloat] = useState<string | null>(null);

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
    if (poin > 0) {
      bagian.push(`Mantap, kamu dapat +${poin} XP!`);
      setXpFloat(`+${poin} XP`);
      setTimeout(() => setXpFloat(null), 1600);
    }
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
      await load(); // kembalikan papan ke keadaan server
    } finally {
      setBusyId(null);
    }
  }

  // geser kartu di layar dulu supaya terasa cepat, server menyusul
  function geserLokal(t: Task, col: Col, pos: number) {
    setData((d) => {
      if (!d) return d;
      const cols = d.columns.map((c) => ({
        ...c,
        tasks: c.tasks.filter((x) => x.id !== t.id),
      }));
      const tujuan = cols.find((c) => c.key === col);
      if (tujuan)
        tujuan.tasks.splice(Math.min(pos, tujuan.tasks.length), 0, { ...t, col });
      return { ...d, columns: cols };
    });
  }

  async function pindah(t: Task, col: Col, posisi?: number) {
    if (!data) return;
    if (col === "butuh_bantuan") {
      lempar(t);
      return;
    }
    if (col === t.col && posisi === undefined) return;

    // kartu yang sudah beres boleh dibuka lagi, tapi pakai konfirmasi
    if (t.col === "beres" && col !== "beres") {
      const ya = await confirm(
        `"${t.title}" akan dipindah ke ${LABEL_KOLOM[col]}. XP yang sudah didapat tetap aman, tapi kalau nanti dibereskan lagi tidak ada XP tambahan.`,
        { title: "Buka lagi tugas yang sudah beres?", confirmLabel: "Ya, pindahkan" }
      );
      if (!ya) return;
    }

    const tujuan = data.columns.find((c) => c.key === col);
    const sisa = tujuan ? tujuan.tasks.filter((x) => x.id !== t.id).length : 0;
    const position = Math.min(posisi ?? sisa, sisa); // default: paling bawah
    geserLokal(t, col, position);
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

  // hitung urutan sisip dari posisi kursor terhadap kartu lain di kolom
  function hitungIdx(e: React.DragEvent<HTMLElement>): number {
    const kartu = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>("[data-kartu]")
    ).filter((el) => el.dataset.kartu !== dragId);
    const i = kartu.findIndex((el) => {
      const r = el.getBoundingClientRect();
      return e.clientY < r.top + r.height / 2;
    });
    return i === -1 ? kartu.length : i;
  }

  function onDragOverKolom(e: React.DragEvent<HTMLElement>, col: Col) {
    if (!dragId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const idx = col === "butuh_bantuan" ? 0 : hitungIdx(e);
    if (!over || over.col !== col || over.idx !== idx) setOver({ col, idx });
  }

  function onDropKolom(e: React.DragEvent<HTMLElement>, col: Col) {
    e.preventDefault();
    const id = dragId;
    const idx = over?.idx ?? 0;
    setDragId(null);
    setOver(null);
    if (!id || !data) return;
    const asal = data.columns.find((c) => c.tasks.some((x) => x.id === id));
    const t = asal?.tasks.find((x) => x.id === id);
    if (!t || !asal) return;
    // dilepas di tempat yang sama: tidak perlu apa-apa
    if (col === t.col && asal.tasks.findIndex((x) => x.id === id) === idx) return;
    pindah(t, col, idx);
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
  const jumlahTugas = columns.reduce((n, c) => n + c.tasks.length, 0);
  const persenBeres = jumlahTugas > 0 ? (jumlahBeres / jumlahTugas) * 100 : 0;

  // isi menu "⋯" di tiap kartu
  function itemMenu(t: Task): ItemMenu[] {
    const items: ItemMenu[] = [];
    if (canEdit && t.col !== "butuh_bantuan") {
      items.push({ judul: "Pindah ke" });
      for (const o of PINDAH_KE)
        items.push({
          label: o.label,
          warna: WARNA_KOLOM[o.key],
          aktif: o.key === t.col,
          disabled: o.key === t.col,
          onPilih: () => pindah(t, o.key),
        });
      items.push("garis");
    }
    items.push({ label: "Lihat detail", onPilih: () => setOpenTaskId(t.id) });
    if (canEdit && t.col !== "butuh_bantuan" && t.col !== "beres")
      items.push({ label: "Minta tolong teman", onPilih: () => lempar(t) });
    if (canDelete)
      items.push({ label: "Hapus tugas", bahaya: true, onPilih: () => hapus(t) });
    return items;
  }

  const placeholder = (
    <div
      aria-hidden="true"
      className="h-14 rounded-xl border-2 border-dashed border-[var(--ink)] bg-white/50"
    />
  );

  return (
    <div className="space-y-6">
      <Link
        href={`/o/${slug}/boards`}
        className="btn btn-ghost btn-sm -ml-3"
      >
        ← Semua board
      </Link>

      {/* header papan: judul, progres, dan hitung mundur seperti di konsep */}
      <div className="flex flex-wrap items-stretch justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="space-y-1">
            <h1 className="text-3xl font-extrabold">{board.name}</h1>
            {board.eventName && (
              <p className="text-sm text-[var(--mute)]">
                {board.eventName}
                {board.eventDate && ` · ${formatTanggal(board.eventDate)}`}
              </p>
            )}
          </div>
          {jumlahTugas > 0 && (
            <div className="max-w-md space-y-1">
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-[var(--line)]"
                role="progressbar"
                aria-label="Tugas beres"
                aria-valuenow={jumlahBeres}
                aria-valuemin={0}
                aria-valuemax={jumlahTugas}
              >
                <div
                  className="h-full rounded-full bg-[var(--calliste)] transition-[width] duration-500"
                  style={{ width: `${persenBeres}%` }}
                />
              </div>
              <p className="text-xs text-[var(--mute)]">
                {jumlahBeres} dari {jumlahTugas} tugas beres
              </p>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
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
          </div>
        </div>

        {board.daysLeft !== null && (
          <div className="flex min-w-[180px] flex-col justify-center rounded-2xl border-2 border-[var(--ink)] bg-[var(--wine)] px-6 py-4 text-[var(--aloe)] shadow-[0_3px_0_var(--ink)]">
            <span className="text-xs font-semibold text-[#f1d9dd]">
              {board.daysLeft > 0
                ? "Menuju hari H"
                : board.daysLeft === 0
                ? "Hari ini acaranya!"
                : "Acara sudah lewat"}
            </span>
            <span className="font-[family-name:var(--font-display)] text-4xl font-extrabold leading-tight">
              {board.daysLeft > 0
                ? `H-${board.daysLeft}`
                : board.daysLeft === 0
                ? "Hari H"
                : "Selesai"}
            </span>
            {board.eventDate && (
              <span className="text-xs text-[#f1d9dd]">
                {formatTanggal(board.eventDate)}
              </span>
            )}
          </div>
        )}
      </div>

      {panic && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--wine)] px-5 py-4 text-white"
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
          Klik kartu untuk melihat detailnya.
        </p>
      )}
      {canEdit && (
        <p className="hidden text-xs text-[var(--mute)] md:block">
          Tips: seret kartu ke kolom lain untuk memindahkannya, atau pakai
          tombol di bawah kartu.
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
      <div className="grid auto-cols-[minmax(272px,1fr)] grid-flow-col gap-4 overflow-x-auto pb-4">
        {kolomTampil.map((c) => {
          const jadiTujuan = over?.col === c.key && dragId !== null;
          let k = 0; // urutan kartu selain yang sedang diseret
          return (
            <section
              key={c.key}
              aria-label={`Kolom ${c.label}`}
              onDragOver={(e) => onDragOverKolom(e, c.key)}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node))
                  setOver(null);
              }}
              onDrop={(e) => onDropKolom(e, c.key)}
              className={`min-h-[280px] space-y-2.5 rounded-2xl border-t-[6px] p-3 transition-colors ${
                panic ? "bg-[#f3d9dd]" : "bg-[var(--soft)]"
              } ${jadiTujuan ? "ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--bg)]" : ""}`}
              style={{ borderTopColor: WARNA_KOLOM[c.key] }}
            >
              <h2 className="flex items-center justify-between px-1 pb-1 font-[family-name:var(--font-body)] text-sm font-bold">
                {c.label}
                <span
                  className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-[var(--mute)]"
                  aria-label={`${c.tasks.length} tugas`}
                >
                  {c.tasks.length}
                </span>
              </h2>

              {c.tasks.length === 0 && !jadiTujuan && (
                <p className="rounded-xl border border-dashed border-[#c9bcb6] p-4 text-center text-xs text-[var(--mute)]">
                  {c.key === "butuh_bantuan" && dragId
                    ? "Lepas di sini untuk minta tolong teman."
                    : KOSONG[c.key] ?? "Belum ada tugas."}
                </p>
              )}

              {c.tasks.map((t) => {
                const diseret = t.id === dragId;
                const sisip = !diseret && jadiTujuan && over?.idx === k;
                if (!diseret) k++;
                const bisaSeret =
                  canEdit && t.col !== "butuh_bantuan" && busyId !== t.id;
                const berikut = BERIKUTNYA[t.col];
                const beres = t.col === "beres";
                return (
                  <div key={t.id} className="space-y-2.5">
                    {sisip && placeholder}
                    <article
                      data-kartu={t.id}
                      draggable={bisaSeret}
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", t.id);
                        e.dataTransfer.effectAllowed = "move";
                        setDragId(t.id);
                      }}
                      onDragEnd={() => {
                        setDragId(null);
                        setOver(null);
                      }}
                      onClick={() => setOpenTaskId(t.id)}
                      className={`group rounded-xl border-[1.5px] bg-white p-3.5 text-sm shadow-[0_2px_0_rgba(42,16,23,0.08)] transition hover:-translate-y-0.5 hover:border-[var(--ink)] hover:shadow-[0_3px_0_var(--ink)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
                        t.late && !beres ? "border-[#e7b4b8]" : "border-[var(--line)]"
                      } ${bisaSeret ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"} ${
                        diseret ? "opacity-40" : ""
                      } ${busyId === t.id ? "opacity-60" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenTaskId(t.id);
                          }}
                          className={`text-left font-semibold leading-snug outline-none hover:text-[var(--wine)] ${
                            beres ? "text-[var(--mute)] line-through decoration-2" : ""
                          }`}
                        >
                          {t.title}
                        </button>
                        <span
                          className="shrink-0 rounded-md border-[1.5px] border-[var(--ink)] px-1.5 text-xs font-extrabold"
                          title={`Ukuran ${t.size}`}
                          aria-label={`Ukuran ${t.size}`}
                        >
                          {t.size}
                        </span>
                      </div>

                      {t.description && !beres && (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--mute)]">
                          {t.description}
                        </p>
                      )}

                      <div className="mt-3 flex items-center gap-1.5 text-xs">
                        {beres ? (
                          <span className="rounded-md bg-[var(--aloe)] px-1.5 py-0.5 font-bold text-[var(--ok-text)]">
                            Beres ✓
                          </span>
                        ) : (
                          <>
                            {t.dueDate && (
                              <span
                                className={`rounded-md px-1.5 py-0.5 font-semibold ${
                                  t.late || t.hot
                                    ? "bg-[var(--wine)] text-white"
                                    : "bg-[var(--bg)] text-[var(--mute)]"
                                }`}
                              >
                                {t.late ? "Telat · " : ""}
                                {formatTanggal(t.dueDate)}
                              </span>
                            )}
                            {t.hot && !t.late && (
                              <span className="font-semibold text-[var(--wine)]">Segera</span>
                            )}
                          </>
                        )}
                        <span className="ml-auto" title={t.assignee?.displayName ?? "Belum ada PJ"}>
                          {t.assignee ? (
                            <span className="flex items-center gap-1.5 text-[var(--mute)]">
                              <span className="hidden max-w-[90px] truncate sm:inline">
                                {t.assignee.displayName.split(" ")[0]}
                              </span>
                              <Avatar
                                name={t.assignee.displayName}
                                color={t.assignee.avatarColor}
                                size="sm"
                              />
                            </span>
                          ) : (
                            <span className="flex h-8 items-center rounded-full border border-dashed border-[#c9bcb6] px-2 text-[var(--mute)]">
                              Belum ada PJ
                            </span>
                          )}
                        </span>
                      </div>

                      {(canEdit || canDelete) && (
                        <div
                          className="mt-3 flex items-center gap-1.5 border-t border-[var(--line)] pt-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {t.col === "butuh_bantuan" ? (
                            <button
                              onClick={() => tangkap(t)}
                              disabled={busyId === t.id}
                              className="btn btn-sm flex-1 disabled:opacity-50"
                            >
                              Ambil alih tugas ini
                            </button>
                          ) : berikut ? (
                            <button
                              onClick={() => pindah(t, berikut)}
                              disabled={busyId === t.id}
                              className="btn btn-outline btn-sm flex-1 justify-between disabled:opacity-50"
                            >
                              <span className="flex items-center gap-2">
                                <span
                                  aria-hidden="true"
                                  className="h-2.5 w-2.5 rounded-full"
                                  style={{ backgroundColor: WARNA_KOLOM[berikut] }}
                                />
                                Geser ke {LABEL_KOLOM[berikut]}
                              </span>
                              <span aria-hidden="true">→</span>
                            </button>
                          ) : (
                            <span className="flex-1 text-xs text-[var(--mute)]">
                              Kerja bagus!
                            </span>
                          )}
                          <MenuAksi
                            label={`Aksi lain untuk "${t.title}"`}
                            items={itemMenu(t)}
                            tombol={<span aria-hidden="true" className="text-lg leading-none">⋯</span>}
                            className="btn btn-ghost btn-sm w-9 px-0"
                          />
                        </div>
                      )}
                    </article>
                  </div>
                );
              })}
              {jadiTujuan && over?.idx === k && placeholder}
            </section>
          );
        })}
      </div>

      {xpFloat && (
        <div
          aria-hidden="true"
          className="xp-float pointer-events-none fixed bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-full border-2 border-[var(--ink)] bg-[var(--aloe)] px-5 py-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--wine)] shadow-[0_3px_0_var(--ink)]"
        >
          {xpFloat}
        </div>
      )}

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

      {confirmDialog}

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