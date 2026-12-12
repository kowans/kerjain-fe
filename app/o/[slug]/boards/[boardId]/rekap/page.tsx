"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { toApiError } from "@/lib/helpers";
import type { RecapResponse } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";
import Avatar from "@/components/Avatar";

export default function RekapPage() {
  const { slug, boardId } = useParams<{ slug: string; boardId: string }>();
  const [data, setData] = useState<RecapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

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
  }, [slug, boardId]);

  if (loading) return <p className="text-[var(--mute)]">Memuat...</p>;
  if (error?.status === 404) return <TidakDitemukan />;

  if (error?.code === "FEATURE_NOT_IN_PLAN") {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-extrabold">Rekap acara</h1>
        <p className="rounded-lg border border-[#d9bfb2] bg-[#f5ebe6] px-4 py-3 text-sm">
          Rekap acara tidak termasuk paket organisasi ini. Upgrade di{" "}
          <Link href={`/o/${slug}/settings`} className="font-semibold">
            Pengaturan
          </Link>
          .
        </p>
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
        <p className="rounded-lg border border-[#d9bfb2] bg-[#f5ebe6] px-4 py-3 text-sm">
          {error.message}
        </p>
      </div>
    );
  }

  if (error) return <p className="text-[#a3262f]">{error.message}</p>;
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
            {board.eventDate && ` · ${board.eventDate}`}
          </p>
        )}
      </div>

      <section className="card space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-[var(--mute)]">Tugas beres</p>
            <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold">
              {totals.tasksDone} dari {totals.tasksTotal}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-[var(--mute)]">Total XP</p>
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
        <p className="text-sm text-[var(--mute)]">
          Belum ada anggota yang menyelesaikan tugas di board ini.
        </p>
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
                <p className="text-xs text-[var(--mute)]">XP</p>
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
                  Belum punya badge.
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}