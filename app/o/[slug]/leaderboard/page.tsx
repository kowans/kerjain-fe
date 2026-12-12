"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { toApiError } from "@/lib/helpers";
import type { LeaderboardResponse } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";

type Period = "week" | "all";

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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Leaderboard</h1>
        <div className="flex gap-1 text-sm">
          {(["week", "all"] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`rounded border px-3 py-1 ${
                period === p ? "bg-black text-white" : ""
              }`}
            >
              {p === "week" ? "Minggu ini" : "Sepanjang waktu"}
            </button>
          ))}
        </div>
      </div>

      {loading && <p>Memuat...</p>}
      {error && <p className="text-red-600">{error.message}</p>}

      {!loading && data && data.entries.length === 0 && (
        <p className="text-sm text-gray-600">Belum ada anggota.</p>
      )}

      <ol className="space-y-2">
        {data?.entries.map((e) => (
          <li key={e.user.id}>
            <Link
              href={`/o/${slug}/members/${e.user.id}`}
              className="flex items-center justify-between rounded-lg border p-3 hover:bg-gray-50"
            >
              <span className="flex items-center gap-3">
                <span className="w-6 text-center text-lg font-bold">
                  {e.rank}
                </span>
                <span
                  className="inline-block h-8 w-8 rounded-full"
                  style={{ backgroundColor: e.user.avatarColor }}
                />
                <span>
                  <span className="block font-medium">
                    {e.user.displayName}
                  </span>
                  <span className="block text-xs text-gray-600">
                    {e.level} · {e.tasksDone} tugas beres
                  </span>
                </span>
              </span>
              <span className="font-semibold">{e.xp} XP</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}