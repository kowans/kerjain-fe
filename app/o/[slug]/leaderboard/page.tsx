"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { toApiError } from "@/lib/helpers";
import type { LeaderboardResponse } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";
import Avatar from "@/components/Avatar";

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
  }, [slug, period]);

  if (error?.status === 404) return <TidakDitemukan />;

  // XP tertinggi dipakai sebagai 100% di meter
  const xpMaks = Math.max(1, ...(data?.entries.map((e) => e.xp) ?? [0]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold">Leaderboard</h1>
        <div className="flex gap-2">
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

      {loading && <p className="text-[var(--mute)]">Memuat...</p>}
      {error && <p className="text-[#a3262f]">{error.message}</p>}

      {!loading && data && data.entries.length === 0 && (
        <p className="text-sm text-[var(--mute)]">Belum ada anggota.</p>
      )}

      <ol className="space-y-3">
        {data?.entries.map((e) => (
          <li key={e.user.id}>
            <Link
              href={`/o/${slug}/members/${e.user.id}`}
              className="card flex items-center gap-4 p-4 text-[var(--ink)] no-underline transition-colors hover:border-[var(--ink)]"
            >
              <span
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
                  <span className="font-semibold">{e.user.displayName}</span>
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
                  {e.tasksDone} tugas beres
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