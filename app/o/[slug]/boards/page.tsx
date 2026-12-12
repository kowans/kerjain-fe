"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import {
  COL_LABEL,
  formatTanggal,
  labelHari,
  pesanError,
  toApiError,
} from "@/lib/helpers";
import { Kosong, KotakError, Memuat, Pesan } from "@/components/Status";
import type { Board, BoardsResponse, Col, MeResponse } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";
import { useConfirm } from "@/components/useConfirm";

export default function BoardsPage() {
  const { slug } = useParams<{ slug: string }>();
  const { confirm, confirmDialog } = useConfirm();

  const [data, setData] = useState<BoardsResponse | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [actionError, setActionError] = useState("");

  // form buat board
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [eventName, setEventName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const canManage = role === "owner" || role === "admin";

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api<BoardsResponse>(
        `/o/${slug}/boards${showArchived ? "?archived=true" : ""}`
      );
      setData(res);
    } catch (err) {
      setData(null);
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  }, [slug, showArchived]);

  useEffect(() => {
    load();
  }, [load]);

  // ambil peran user di organisasi ini
  useEffect(() => {
    api<MeResponse>("/auth/me")
      .then((me) => {
        const m = me.memberships.find((x) => x.org.slug === slug);
        setRole(m ? m.role : null);
      })
      .catch(() => {});
  }, [slug]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const body: Record<string, string> = { name: name.trim() };
      if (eventName.trim()) body.eventName = eventName.trim();
      if (eventDate) body.eventDate = eventDate;

      await api<Board>(`/o/${slug}/boards`, { method: "POST", body });
      setNotice(`Board "${body.name}" siap dipakai. Yuk mulai isi tugasnya.`);

      setName("");
      setEventName("");
      setEventDate("");
      setFormOpen(false);
      await load();
    } catch (err) {
      // termasuk QUOTA_BOARDS: pesan dari server sudah lengkap
      setFormError(pesanError(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(b: Board, archived: boolean) {
    if (
      archived &&
      !(await confirm(
        `Board "${b.name}" akan dipindah ke arsip. Isinya tetap aman dan bisa dipulihkan kapan saja, dan slot board-mu bertambah satu.`,
        {
          title: "Arsipkan board ini?",
          confirmLabel: "Arsipkan",
        }
      ))
    ) {
      return;
    }
    setActionError("");
    setNotice("");
    try {
      await api<Board>(`/o/${slug}/boards/${b.id}`, {
        method: "PATCH",
        body: { archived },
      });
      setNotice(
        archived
          ? `"${b.name}" sudah diarsipkan.`
          : `"${b.name}" aktif lagi.`
      );
      await load();
    } catch (err) {
      setActionError(pesanError(err));
    }
  }

  if (error?.status === 404) return <TidakDitemukan />;

  const penuh =
    data && data.usage.limit !== null && data.usage.used >= data.usage.limit;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold">
            {showArchived ? "Arsip board" : "Board"}
          </h1>
          {data && !showArchived && (
            <p className="text-sm text-[var(--mute)]">
              {data.usage.limit !== null ? (
                <>
                  <span className="font-semibold text-[var(--ink)]">
                    {data.usage.used} dari {data.usage.limit}
                  </span>{" "}
                  slot board aktif sudah terpakai
                </>
              ) : (
                <>
                  <span className="font-semibold text-[var(--ink)]">
                    {data.usage.used}
                  </span>{" "}
                  board aktif, tanpa batas
                </>
              )}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setShowArchived((v) => !v);
              setNotice("");
              setActionError("");
            }}
            className="btn btn-outline"
          >
            {showArchived ? "← Board aktif" : "Lihat arsip"}
          </button>
          {canManage && !showArchived && (
            <button
              onClick={() => {
                setFormOpen((v) => !v);
                setFormError("");
              }}
              className={formOpen ? "btn btn-outline" : "btn"}
            >
              {formOpen ? "Batal" : "+ Buat board"}
            </button>
          )}
        </div>
      </div>

      {/* info untuk yang tidak boleh buat board */}
      {role && !canManage && !showArchived && (
        <p className="text-sm text-[var(--mute)]">
          Board dibuat dan diarsipkan oleh Ketua atau BPH. Kamu tetap bisa
          membuka dan mengisi tugas di dalamnya.
        </p>
      )}

      {/* peringatan kuota penuh */}
      {canManage && penuh && !showArchived && (
        <Pesan jenis="info">
          Slot board di paketmu sudah penuh. Arsipkan board yang sudah
          selesai, atau naik paket di{" "}
          <Link href={`/o/${slug}/settings`} className="font-semibold">
            Pengaturan
          </Link>
          .
        </Pesan>
      )}

      {/* form buat board */}
      {formOpen && (
        <form onSubmit={handleCreate} className="card space-y-4">
          <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
            Board baru
          </h2>
          <p className="text-sm text-[var(--mute)]">
            Satu board biasanya untuk satu acara atau satu proker. Kalau
            tanggal acaranya diisi, hitung mundur ke hari H langsung jalan.
          </p>

          <div className="space-y-1">
            <label htmlFor="board-nama" className="text-sm font-medium">
              Nama board
            </label>
            <input
              id="board-nama"
              autoFocus
              type="text"
              placeholder="Contoh: Persiapan Festival Budaya"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full"
              required
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="board-acara" className="text-sm font-medium">
                Nama acara <span className="font-normal text-[var(--mute)]">(boleh dikosongkan)</span>
              </label>
              <input
                id="board-acara"
                type="text"
                placeholder="Festival Budaya"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="board-tanggal" className="text-sm font-medium">
                Tanggal acara <span className="font-normal text-[var(--mute)]">(boleh dikosongkan)</span>
              </label>
              <input
                id="board-tanggal"
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full"
              />
            </div>
          </div>

          {formError && <Pesan jenis="error">{formError}</Pesan>}

          <button
            type="submit"
            disabled={saving}
            className="btn disabled:opacity-50"
          >
            {saving ? "Lagi dibuat..." : "Buat board"}
          </button>
        </form>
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

      {loading && !data && <Memuat />}
      {error && error.status !== 404 && (
        <KotakError pesan={error.message} onRetry={load} />
      )}

      {/* daftar board */}
      {!loading && data && data.items.length === 0 &&
        (showArchived ? (
          <Kosong
            judul="Arsip masih kosong"
            isi="Board yang sudah selesai dan diarsipkan akan disimpan di sini."
          />
        ) : (
          <Kosong
            judul="Belum ada board"
            isi={
              canManage
                ? "Buat board pertama untuk acara atau proker yang sedang jalan."
                : "Belum ada board di organisasi ini. Tunggu Ketua atau BPH membuatnya, ya."
            }
            aksi={
              canManage && !formOpen
                ? { label: "+ Buat board", onClick: () => setFormOpen(true) }
                : undefined
            }
          />
        ))}

      <div className="grid gap-6 md:grid-cols-2">
        {data?.items.map((b) => {
          const hari = labelHari(b.daysLeft);
          const total = Object.values(b.taskCounts).reduce(
            (a: number, n) => a + (n ?? 0),
            0
          );
          const beres = b.taskCounts.beres ?? 0;
          const counts = (Object.keys(COL_LABEL) as Col[]).filter(
            (k) => (b.taskCounts[k] ?? 0) > 0 || k !== "butuh_bantuan"
          );
          return (
            <div key={b.id} className="card space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="font-[family-name:var(--font-body)] text-xl font-bold">
                    {b.name}
                  </h2>
                  {b.eventName && (
                    <p className="text-sm text-[var(--mute)]">
                      {b.eventName}
                      {b.eventDate && ` · ${formatTanggal(b.eventDate)}`}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1">
                  {hari && <span className="chip">{hari}</span>}
                  {b.panicMode && (
                    <span className="chip chip-hot">Mode Panik</span>
                  )}
                </div>
              </div>

              {total > 0 ? (
                <div className="space-y-1.5">
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--line)]"
                    role="progressbar"
                    aria-label="Tugas beres"
                    aria-valuenow={beres}
                    aria-valuemin={0}
                    aria-valuemax={total}
                  >
                    <div
                      className="h-full rounded-full bg-[var(--calliste)]"
                      style={{ width: `${(beres / total) * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-[var(--mute)]">
                    {counts
                      .map((k) => `${COL_LABEL[k]} ${b.taskCounts[k] ?? 0}`)
                      .join(" · ")}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-[var(--mute)]">Belum ada tugas.</p>
              )}

              <div className="flex items-center justify-between border-t border-[var(--line)] pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  {!b.archivedAt ? (
                    <Link href={`/o/${slug}/boards/${b.id}`} className="btn">
                      Buka board
                    </Link>
                  ) : (
                    <span className="chip">Diarsipkan</span>
                  )}
                  {b.recapAvailable && (
                    <Link
                      href={`/o/${slug}/boards/${b.id}/rekap`}
                      className="btn btn-outline"
                    >
                      Lihat rekap
                    </Link>
                  )}
                </div>

                {canManage && (
                  <button
                    onClick={() => handleArchive(b, !b.archivedAt)}
                    className={
                      b.archivedAt
                        ? "btn btn-outline btn-sm"
                        : "btn btn-ghost btn-sm"
                    }
                  >
                    {b.archivedAt ? "Pulihkan" : "Arsipkan"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {confirmDialog}
    </div>
  );
}