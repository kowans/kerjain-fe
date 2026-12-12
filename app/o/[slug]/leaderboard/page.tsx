"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { toApiError } from "@/lib/helpers";
import type { LeaderboardResponse } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";
import Avatar from "@/components/Avatar";
import { Kosong, KotakError, Memuat } from "@/components/Status";
import { useMe } from "@/lib/useMe";

type Period = "week" | "all";

// warna lencana peringkat: 1-3 diberi warna, sisanya polos
function warnaRank(rank: number): string {
  if (rank === 1) return "bg-[var(--apricot)] text-[var(--ink)]";
  if (rank === 2) return "bg-[var(--aloe)] text-[var(--ink)]";
  if (rank === 3) return "bg-[var(--sky)] text-[var(--ink)]";
  return "bg-[var(--soft)] text-[var(--mute)]";
}

export default function LeaderboardPage() {
  const { slug } = useParams<{ slug: string }>();
  const [period, setPeriod] = useState<Period>("week");
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [ulang, setUlang] = useState(0);
  const { me } = useMe(slug);

  useEffect(() => {
    let batal = false;
    setLoading(true);
    setError(null);

    api<LeaderboardResponse>(`/o/${slug}/leaderboard?period=${period}`)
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
  }, [slug, period, ulang]);

  if (error?.status === 404) return <TidakDitemukan />;

  // XP tertinggi dipakai sebagai 100% di meter
  const xpMaks = Math.max(1, ...(data?.entries.map((e) => e.xp) ?? [0]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold">Leaderboard</h1>
          <p className="text-sm text-[var(--mute)]">
            XP didapat dari tugas yang beres (S 10, M 25, L 50), ditambah
            bonus kalau selesai lebih awal, membantu teman, atau me-review.
          </p>
        </div>
        <div className="flex gap-2" role="group" aria-label="Periode">
          {(["week", "all"] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              aria-pressed={period === p}
              className={`btn btn-sm ${period === p ? "" : "btn-outline"}`}
            >
              {p === "week" ? "Minggu ini" : "Sepanjang waktu"}
            </button>
          ))}
        </div>
      </div>

      {loading && !data && <Memuat />}
      {error && (
        <KotakError pesan={error.message} onRetry={() => setUlang((n) => n + 1)} />
      )}

      {!loading && data && data.entries.length === 0 && (
        <Kosong
          judul="Papan skor masih kosong"
          isi="Begitu ada tugas yang beres, peringkatnya langsung muncul di sini."
        />
      )}

      <ol
        className={`space-y-3 transition-opacity ${
          loading && data ? "opacity-50" : ""
        }`}
        aria-busy={loading}
      >
        {data?.entries.map((e) => (
          <li key={e.user.id}>
            <Link
              href={`/o/${slug}/members/${e.user.id}`}
              className={`card flex items-center gap-4 p-4 text-[var(--ink)] no-underline transition-colors hover:border-[var(--ink)] ${
                e.user.id === me?.user.id ? "border-2 border-[var(--apricot)]" : ""
              }`}
            >
              <span
                aria-label={`Peringkat ${e.rank}`}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${warnaRank(
                  e.rank
                )}`}
              >
                {e.rank}
              </span>
              <Avatar
                name={e.user.displayName}
                color={e.user.avatarColor}
                size="md"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold">
                    {e.user.displayName}
                    {e.user.id === me?.user.id && (
                      <span className="font-normal text-[var(--mute)]"> (kamu)</span>
                    )}
                  </span>
                  <span className="chip">{e.level}</span>
                </div>
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--line)]"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full bg-[var(--sky)]"
                    style={{ width: `${(e.xp / xpMaks) * 100}%` }}
                  />
                </div>
                <p className="text-xs text-[var(--mute)]">
                  {e.tasksDone > 0
                    ? `${e.tasksDone} tugas beres`
                    : "Belum ada tugas yang beres"}
                </p>
              </div>
              <span className="whitespace-nowrap font-[family-name:var(--font-display)] text-lg font-extrabold">
                {e.xp} XP
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}