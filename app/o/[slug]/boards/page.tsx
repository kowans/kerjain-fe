"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import type { Board, BoardsResponse, Col, MeResponse } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";
import { useConfirm } from "@/components/useConfirm";

const COL_LABEL: Record<Col, string> = {
  ide: "Ide",
  dikerjain: "Dikerjain",
  review: "Review",
  beres: "Beres",
  butuh_bantuan: "Butuh Bantuan",
};

// ambil pesan error dari API, termasuk pesan per field kalau ada
function pesanError(err: unknown): string {
  if (err instanceof ApiError) {
    const fields = err.details?.fields as Record<string, string> | undefined;
    const detail = fields ? Object.values(fields).join(" ") : "";
    return detail || err.message;
  }
  return "Terjadi kesalahan.";
}

function labelHari(b: Board) {
  if (b.daysLeft === null) return null;
  if (b.daysLeft > 0) return `${b.daysLeft} hari lagi`;
  if (b.daysLeft === 0) return "Hari ini!";
  return "Sudah lewat";
}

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
      setError(
        err instanceof ApiError
          ? err
          : new ApiError(0, "INTERNAL", "Terjadi kesalahan.")
      );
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
        `Arsipkan board "${b.name}"? Kuota board akan kembali tersedia.`,
        {
          title: "Arsipkan board?",
          confirmLabel: "Arsipkan",
        }
      ))
    ) {
      return;
    }
    setActionError("");
    try {
      await api<Board>(`/o/${slug}/boards/${b.id}`, {
        method: "PATCH",
        body: { archived },
      });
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
          <h1 className="text-3xl font-extrabold">Board</h1>
          {data && !showArchived && (
            <p className="text-sm text-[var(--mute)]">
              Terpakai{" "}
              <span className="font-semibold text-[var(--ink)]">
                {data.usage.used}
                {data.usage.limit !== null
                  ? ` dari ${data.usage.limit}`
                  : " (tanpa batas)"}
              </span>{" "}
              board aktif
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowArchived((v) => !v)}
            className="btn btn-outline"
          >
            {showArchived ? "Lihat board aktif" : "Lihat arsip"}
          </button>
          {canManage && !showArchived && (
            <button
              onClick={() => {
                setFormOpen((v) => !v);
                setFormError("");
              }}
              className={formOpen ? "btn btn-outline" : "btn"}
            >
              {formOpen ? "Tutup" : "+ Buat board"}
            </button>
          )}
        </div>
      </div>

      {/* info untuk yang tidak boleh buat board */}
      {role && !canManage && !showArchived && (
        <p className="text-sm text-[var(--mute)]">
          Hanya Ketua dan BPH yang bisa membuat atau mengarsipkan board.
        </p>
      )}

      {/* peringatan kuota penuh */}
      {canManage && penuh && !showArchived && (
        <p className="rounded-lg border border-[#d9bfb2] bg-[#f5ebe6] px-4 py-3 text-sm">
          Kuota board paket {data?.usage.limit === 2 ? "Free" : "ini"} sudah
          penuh. Arsipkan board lama atau upgrade paket di{" "}
          <Link href={`/o/${slug}/settings`} className="font-semibold">
            Pengaturan
          </Link>
          .
        </p>
      )}

      {/* form buat board */}
      {formOpen && (
        <form onSubmit={handleCreate} className="card space-y-4">
          <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
            Board baru
          </h2>

          <div className="space-y-1">
            <label className="text-sm font-medium">Nama board</label>
            <input
              type="text"
              placeholder="Acara Utama"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full"
              required
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <label className="text-sm font-medium">
                Nama acara (opsional)
              </label>
              <input
                type="text"
                placeholder="Festival Budaya"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">
                Tanggal acara (opsional)
              </label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full"
              />
            </div>
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-lg border border-[#e7b4b8] bg-[#fbe9ea] px-4 py-2 text-sm font-medium text-[#a3262f]"
            >
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="btn disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : "Simpan board"}
          </button>
        </form>
      )}

      {actionError && (
        <p
          role="alert"
          className="rounded-lg border border-[#e7b4b8] bg-[#fbe9ea] px-4 py-2 text-sm font-medium text-[#a3262f]"
        >
          {actionError}
        </p>
      )}

      {loading && <p className="text-[var(--mute)]">Memuat...</p>}
      {error && error.status !== 404 && (
        <p className="text-[#a3262f]">{error.message}</p>
      )}

      {/* daftar board */}
      {!loading && data && data.items.length === 0 && (
        <p className="text-sm text-[var(--mute)]">
          {showArchived ? "Belum ada board di arsip." : "Belum ada board."}
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {data?.items.map((b) => {
          const hari = labelHari(b);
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
                      {b.eventDate && ` · ${b.eventDate}`}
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

              <p className="text-xs text-[var(--mute)]">
                {counts
                  .map((k) => `${COL_LABEL[k]} ${b.taskCounts[k] ?? 0}`)
                  .join(" · ")}
              </p>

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