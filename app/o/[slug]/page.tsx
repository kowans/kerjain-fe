"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import type { Col, TenantHome } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";

const COL_LABEL: Record<Col, string> = {
  ide: "Ide",
  dikerjain: "Dikerjain",
  review: "Review",
  beres: "Beres",
  butuh_bantuan: "Butuh Bantuan",
};

const ROLE_LABEL: Record<string, string> = {
  owner: "Ketua",
  admin: "BPH",
  member: "Staf",
  viewer: "Pembina",
};

export default function BerandaPage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<TenantHome | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let batal = false;
    setLoading(true);
    setError(null);
    setData(null);

    api<TenantHome>(`/o/${slug}`)
      .then((res) => {
        if (!batal) setData(res);
      })
      .catch((err) => {
        if (!batal) {
          setError(
            err instanceof ApiError
              ? err
              : new ApiError(0, "INTERNAL", "Terjadi kesalahan.")
          );
        }
      })
      .finally(() => {
        if (!batal) setLoading(false);
      });

    return () => {
      batal = true;
    };
  }, [slug]);

  if (loading) return <p className="text-[var(--mute)]">Memuat...</p>;

  // organisasi bukan milik user atau slug tidak ada
  if (error?.status === 404) return <TidakDitemukan />;
  if (error) return <p className="text-[#a3262f]">{error.message}</p>;
  if (!data) return null;

  const base = `/o/${slug}`;

  return (
    <div className="space-y-8">
      {/* judul */}
      <div className="space-y-3">
        <h1 className="text-3xl font-extrabold">{data.org.name}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip">{ROLE_LABEL[data.myRole]}</span>
          <span className="chip capitalize">Paket {data.org.plan}</span>
          {data.unreadNotifications > 0 && (
            <span className="chip chip-hot">
              {data.unreadNotifications} notifikasi belum dibaca
            </span>
          )}
        </div>
      </div>

      {/* countdown */}
      {data.nextEvent ? (
        <Link
          href={`${base}/boards/${data.nextEvent.boardId}`}
          className="block space-y-1 rounded-xl bg-[var(--wine)] p-6 text-white no-underline hover:bg-[#561a2a]"
        >
          <p className="text-sm font-semibold text-[var(--aloe)]">
            Acara terdekat
          </p>
          <p className="text-xl font-semibold">{data.nextEvent.eventName}</p>
          <p className="font-[family-name:var(--font-display)] text-5xl font-extrabold text-[var(--aloe)]">
            {data.nextEvent.daysLeft > 0
              ? `${data.nextEvent.daysLeft} hari lagi`
              : data.nextEvent.daysLeft === 0
              ? "Hari ini!"
              : "Sudah lewat"}
          </p>
          <p className="text-sm text-[#f1d9dd]">{data.nextEvent.eventDate}</p>
        </Link>
      ) : (
        <section className="card">
          <h2 className="mb-1 font-[family-name:var(--font-body)] text-sm font-bold text-[var(--mute)]">
            Acara terdekat
          </h2>
          <p className="text-sm text-[var(--mute)]">
            Belum ada board dengan tanggal acara.
          </p>
        </section>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* tugas saya */}
        <section className="card space-y-4">
          <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
            Tugas saya
          </h2>
          {data.myTasks.length === 0 ? (
            <p className="text-sm text-[var(--mute)]">Tidak ada tugas aktif.</p>
          ) : (
            <ul className="space-y-2">
              {data.myTasks.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`${base}/boards/${t.boardId}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[var(--line)] px-3 py-2 text-[var(--ink)] no-underline hover:bg-[var(--soft)]"
                  >
                    <span className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                      <span className="truncate">{t.title}</span>
                      {t.hot && <span className="chip chip-hot">Segera</span>}
                    </span>
                    <span className="shrink-0 text-xs text-[var(--mute)]">
                      {COL_LABEL[t.col]}
                      {t.dueDate && ` · ${t.dueDate}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* top 3 */}
        <section className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
              Top 3 minggu ini
            </h2>
            <Link
              href={`${base}/leaderboard`}
              className="btn btn-outline btn-sm no-underline"
            >
              Lihat semua
            </Link>
          </div>
          {data.top3.length === 0 ? (
            <p className="text-sm text-[var(--mute)]">Belum ada XP.</p>
          ) : (
            <ol className="space-y-2">
              {data.top3.map((e) => (
                <li
                  key={e.user.id}
                  className="flex items-center justify-between rounded-lg border border-[var(--line)] px-3 py-2"
                >
                  <span className="flex items-center gap-3 text-sm font-medium">
                    <span className="w-5 text-center font-bold text-[var(--wine)]">
                      {e.rank}
                    </span>
                    <span
                      className="inline-block h-7 w-7 rounded-full"
                      style={{ backgroundColor: e.user.avatarColor }}
                    />
                    {e.user.displayName}
                  </span>
                  <span className="text-sm font-bold">{e.xp} XP</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <Link href={`${base}/boards`} className="btn no-underline">
        Buka daftar board
      </Link>
    </div>
  );
}