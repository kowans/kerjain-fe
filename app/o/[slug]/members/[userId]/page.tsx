"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { ROLE_LABEL, toApiError } from "@/lib/helpers";
import type { MemberProfile } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";
import Avatar from "@/components/Avatar";
import { KotakError, Memuat } from "@/components/Status";

export default function ProfilPage() {
  const { slug, userId } = useParams<{ slug: string; userId: string }>();
  const [data, setData] = useState<MemberProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [ulang, setUlang] = useState(0);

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
  }, [slug, userId, ulang]);

  if (loading) return <Memuat />;
  if (error?.status === 404) return <TidakDitemukan />;
  if (error)
    return (
      <KotakError pesan={error.message} onRetry={() => setUlang((n) => n + 1)} />
    );
  if (!data) return null;

  const { level, xp } = data;
  const persen =
    level.nextMin !== null && level.nextMin > level.min
      ? Math.min(
          100,
          Math.max(0, ((xp.total - level.min) / (level.nextMin - level.min)) * 100)
        )
      : 100;

  const stats = [
    { label: "Beres minggu ini", value: String(data.stats.doneThisWeek) },
    { label: "Dicolek minggu ini", value: `${data.stats.nudgedThisWeek}×` },
    { label: "Tugas yang dipegang", value: String(data.stats.activeTasks) },
    {
      label: "Streak beres beruntun",
      value: data.streakDays > 0 ? `${data.streakDays} hari` : "Belum ada",
    },
  ];

  return (
    <div className="space-y-6">
      <Link
        href={`/o/${slug}/members`}
        className="btn btn-ghost btn-sm -ml-3 w-fit"
      >
        ← Semua anggota
      </Link>

      <div className="flex items-center gap-4">
        <Avatar
          name={data.user.displayName}
          color={data.user.avatarColor}
          size="lg"
        />
        <div className="space-y-1.5">
          <h1 className="text-3xl font-extrabold">{data.user.displayName}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`chip ${data.role === "owner" ? "chip-hot" : ""}`}>
              {ROLE_LABEL[data.role]}
            </span>
            {data.division && <span className="chip">{data.division}</span>}
          </div>
        </div>
      </div>

      <section className="card space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm text-[var(--mute)]">Level sekarang</p>
            <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold">
              {level.name}
            </p>
          </div>
          <div className="text-right">
            <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold">
              {xp.total} XP
            </p>
            <p className="text-xs text-[var(--mute)]">
              {xp.week} XP minggu ini
            </p>
          </div>
        </div>

        <div
          className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--line)]"
          role="progressbar"
          aria-valuenow={Math.round(persen)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progres menuju level berikutnya"
        >
          <div
            className="h-full rounded-full bg-[var(--wine)]"
            style={{ width: `${persen}%` }}
          />
        </div>
        <p className="text-xs text-[var(--mute)]">
          {level.nextName && level.nextMin !== null
            ? `${Math.max(0, level.nextMin - xp.total)} XP lagi menuju ${level.nextName}`
            : "Sudah di level tertinggi. Keren!"}
        </p>
      </section>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card space-y-1 p-4">
            <p className="text-xs text-[var(--mute)]">{s.label}</p>
            <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold">
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <section className="card space-y-3">
        <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
          Badge
        </h2>
        {data.badges.length === 0 ? (
          <p className="text-sm text-[var(--mute)]">
            Belum ada badge yang terbuka. Badge didapat dari kebiasaan baik,
            misalnya rajin bantu teman atau beres sebelum deadline (tersedia
            di paket Pro dan Kampus).
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {data.badges.map((b) => (
              <li key={b.code} className="chip bg-[var(--aloe)] px-3 py-1">
                {b.name}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}