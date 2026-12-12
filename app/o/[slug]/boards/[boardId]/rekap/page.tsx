"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { formatTanggal, toApiError } from "@/lib/helpers";
import { Kosong, KotakError, Memuat, Pesan } from "@/components/Status";
import type { RecapResponse } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";
import Avatar from "@/components/Avatar";

export default function RekapPage() {
  const { slug, boardId } = useParams<{ slug: string; boardId: string }>();
  const [data, setData] = useState<RecapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [ulang, setUlang] = useState(0);

  useEffect(() => {
    let batal = false;
    setLoading(true);
    setError(null);

    api<RecapResponse>(`/o/${slug}/boards/${boardId}/recap`)
      .then((res) => {
        if (!batal) setData(res);
      })
      .catch((err) => {
        if (!batal) {
          setData(null);
          setError(toApiError(err));
        }
      })
      .finally(() => {
        if (!batal) setLoading(false);
      });

    return () => {
      batal = true;
    };
  }, [slug, boardId, ulang]);

  if (loading) return <Memuat teks="Menyusun rekap..." />;
  if (error?.status === 404) return <TidakDitemukan />;

  if (error?.code === "FEATURE_NOT_IN_PLAN") {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-extrabold">Rekap acara</h1>
        <Pesan jenis="info">
          Rekap acara ada di paket Kampus. Ketua bisa naik paket lewat{" "}
          <Link href={`/o/${slug}/settings`} className="font-semibold">
            Pengaturan
          </Link>
          .
        </Pesan>
      </div>
    );
  }

  if (error?.code === "RECAP_NOT_READY") {
    return (
      <div className="space-y-6">
        <Link
          href={`/o/${slug}/boards/${boardId}`}
          className="btn btn-outline btn-sm w-fit"
        >
          ← Kembali ke papan
        </Link>
        <h1 className="text-3xl font-extrabold">Rekap acara</h1>
        <Pesan jenis="info">
          Rekapnya belum bisa dibuka. Rekap baru muncul setelah hari H lewat
          atau setelah board diarsipkan.
        </Pesan>
      </div>
    );
  }

  if (error)
    return (
      <KotakError pesan={error.message} onRetry={() => setUlang((n) => n + 1)} />
    );
  if (!data) return null;

  const { board, totals } = data;
  const persen =
    totals.tasksTotal > 0
      ? Math.min(100, (totals.tasksDone / totals.tasksTotal) * 100)
      : 0;
  // urutkan dari XP terbanyak
  const anggota = [...data.members].sort((a, b) => b.xp - a.xp);

  return (
    <div className="space-y-6">
      <Link
        href={`/o/${slug}/boards/${boardId}`}
        className="btn btn-ghost btn-sm -ml-3 w-fit"
      >
        ← Kembali ke papan
      </Link>

      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold">Rekap {board.name}</h1>
        {board.eventName && (
          <p className="text-sm text-[var(--mute)]">
            {board.eventName}
            {board.eventDate && ` · ${formatTanggal(board.eventDate)}`}
          </p>
        )}
      </div>

      <section className="card space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-[var(--mute)]">Tugas beres</p>
            <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold">
              {totals.tasksDone} dari {totals.tasksTotal}
              <span className="ml-2 font-[family-name:var(--font-body)] text-sm font-semibold text-[var(--mute)]">
                ({Math.round(persen)}%)
              </span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-[var(--mute)]">XP terkumpul</p>
            <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold">
              {totals.xp} XP
            </p>
          </div>
        </div>
        <div
          className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--line)]"
          role="progressbar"
          aria-valuenow={Math.round(persen)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Persentase tugas beres"
        >
          <div
            className="h-full rounded-full bg-[var(--wine)]"
            style={{ width: `${persen}%` }}
          />
        </div>
      </section>

      {anggota.length === 0 && (
        <Kosong
          judul="Belum ada kontribusi tercatat"
          isi="Belum ada anggota yang menyelesaikan tugas di board ini."
        />
      )}

      {anggota.length > 0 && (
        <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
          Kontribusi per anggota
        </h2>
      )}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {anggota.map((m) => (
          <div key={m.user.id} className="card space-y-4">
            <Link
              href={`/o/${slug}/members/${m.user.id}`}
              className="flex items-center gap-3 text-[var(--ink)] no-underline"
            >
              <Avatar
                name={m.user.displayName}
                color={m.user.avatarColor}
                size="md"
              />
              <span className="font-semibold">{m.user.displayName}</span>
            </Link>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-[var(--mute)]">Tugas beres</p>
                <p className="font-[family-name:var(--font-display)] text-xl font-extrabold">
                  {m.tasksDone}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--mute)]">XP dari acara ini</p>
                <p className="font-[family-name:var(--font-display)] text-xl font-extrabold">
                  {m.xp}
                </p>
              </div>
            </div>

            <div className="border-t border-[var(--line)] pt-3">
              {m.topBadge ? (
                <span className="chip bg-[var(--aloe)] px-3 py-1">
                  Badge terakhir: {m.topBadge.name}
                </span>
              ) : (
                <span className="text-xs text-[var(--mute)]">
                  Belum dapat badge.
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}