"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { ROLE_LABEL, toApiError } from "@/lib/helpers";
import type { MemberProfile } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";

export default function ProfilPage() {
  const { slug, userId } = useParams<{ slug: string; userId: string }>();
  const [data, setData] = useState<MemberProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    let batal = false;
    setLoading(true);
    setError(null);

    api<MemberProfile>(`/o/${slug}/members/${userId}`)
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
  }, [slug, userId]);

  if (loading) return <p>Memuat...</p>;
  if (error?.status === 404) return <TidakDitemukan />;
  if (error) return <p className="text-red-600">{error.message}</p>;
  if (!data) return null;

  const { level, xp } = data;
  const persen =
    level.nextMin !== null && level.nextMin > level.min
      ? Math.min(
          100,
          Math.max(0, ((xp.total - level.min) / (level.nextMin - level.min)) * 100)
        )
      : 100;

  return (
    <div className="space-y-4">
      <Link href={`/o/${slug}/members`} className="text-sm underline">
        ← Semua anggota
      </Link>

      <div className="flex items-center gap-3">
        <span
          className="inline-block h-14 w-14 rounded-full"
          style={{ backgroundColor: data.user.avatarColor }}
        />
        <div>
          <h1 className="text-2xl font-bold">{data.user.displayName}</h1>
          <p className="text-sm text-gray-600">
            {ROLE_LABEL[data.role]}
            {data.division && ` · ${data.division}`}
          </p>
        </div>
      </div>

      <section className="space-y-2 rounded-xl border p-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-sm text-gray-600">Level</p>
            <p className="text-xl font-bold">{level.name}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold">{xp.total} XP</p>
            <p className="text-xs text-gray-600">{xp.week} XP minggu ini</p>
          </div>
        </div>

        <div className="h-2 w-full rounded bg-gray-200">
          <div
            className="h-2 rounded bg-black"
            style={{ width: `${persen}%` }}
          />
        </div>
        <p className="text-xs text-gray-600">
          {level.nextName && level.nextMin !== null
            ? `${Math.max(0, level.nextMin - xp.total)} XP lagi menuju ${level.nextName}`
            : "Level tertinggi"}
        </p>
      </section>

      <div className="grid gap-3 md:grid-cols-4">
        <div className="rounded-xl border p-3">
          <p className="text-xs text-gray-600">Beres minggu ini</p>
          <p className="text-xl font-bold">{data.stats.doneThisWeek}</p>
        </div>
        <div className="rounded-xl border p-3">
          <p className="text-xs text-gray-600">Dicolek minggu ini</p>
          <p className="text-xl font-bold">{data.stats.nudgedThisWeek}</p>
        </div>
        <div className="rounded-xl border p-3">
          <p className="text-xs text-gray-600">Tugas aktif</p>
          <p className="text-xl font-bold">{data.stats.activeTasks}</p>
        </div>
        <div className="rounded-xl border p-3">
          <p className="text-xs text-gray-600">Streak</p>
          <p className="text-xl font-bold">{data.streakDays} hari</p>
        </div>
      </div>

      <section className="space-y-2 rounded-xl border p-4">
        <h2 className="font-semibold">Badge</h2>
        {data.badges.length === 0 ? (
          <p className="text-sm text-gray-600">
            Belum ada badge. Fitur badge hanya aktif di paket tertentu.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {data.badges.map((b) => (
              <li
                key={b.code}
                className="rounded-full border px-3 py-1 text-sm"
              >
                {b.name}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}