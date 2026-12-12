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

  if (loading) return <p>Memuat...</p>;

  // organisasi bukan milik user atau slug tidak ada
  if (error?.status === 404) return <TidakDitemukan />;
  if (error) return <p className="text-red-600">{error.message}</p>;
  if (!data) return null;

  const base = `/o/${slug}`;

  return (
    <div className="space-y-6">
      {/* judul */}
      <div>
        <h1 className="text-2xl font-bold">{data.org.name}</h1>
        <p className="text-sm text-gray-600">
          Peran kamu: {ROLE_LABEL[data.myRole]} · Paket {data.org.plan}
          {data.unreadNotifications > 0 &&
            ` · ${data.unreadNotifications} notifikasi belum dibaca`}
        </p>
      </div>

      {/* countdown */}
      <section className="rounded-xl border p-4">
        <h2 className="mb-1 text-sm font-semibold text-gray-600">
          Acara terdekat
        </h2>
        {data.nextEvent ? (
          <Link href={`${base}/boards/${data.nextEvent.boardId}`}>
            <p className="text-lg font-semibold">{data.nextEvent.eventName}</p>
            <p className="text-3xl font-bold">
              {data.nextEvent.daysLeft > 0
                ? `${data.nextEvent.daysLeft} hari lagi`
                : data.nextEvent.daysLeft === 0
                ? "Hari ini!"
                : "Sudah lewat"}
            </p>
            <p className="text-sm text-gray-600">
              {data.nextEvent.eventDate}
            </p>
          </Link>
        ) : (
          <p className="text-sm text-gray-600">
            Belum ada board dengan tanggal acara.
          </p>
        )}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        {/* tugas saya */}
        <section className="rounded-xl border p-4">
          <h2 className="mb-2 font-semibold">Tugas saya</h2>
          {data.myTasks.length === 0 ? (
            <p className="text-sm text-gray-600">Tidak ada tugas aktif.</p>
          ) : (
            <ul className="space-y-2">
              {data.myTasks.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`${base}/boards/${t.boardId}`}
                    className="flex items-center justify-between rounded border p-2 hover:bg-gray-50"
                  >
                    <span>
                      {t.hot && "🔥 "}
                      {t.title}
                    </span>
                    <span className="text-xs text-gray-600">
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
        <section className="rounded-xl border p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold">Top 3 minggu ini</h2>
            <Link href={`${base}/leaderboard`} className="text-sm underline">
              Lihat semua
            </Link>
          </div>
          {data.top3.length === 0 ? (
            <p className="text-sm text-gray-600">Belum ada XP.</p>
          ) : (
            <ol className="space-y-2">
              {data.top3.map((e) => (
                <li
                  key={e.user.id}
                  className="flex items-center justify-between rounded border p-2"
                >
                  <span className="flex items-center gap-2">
                    <span className="w-5 text-center font-bold">{e.rank}</span>
                    <span
                      className="inline-block h-6 w-6 rounded-full"
                      style={{ backgroundColor: e.user.avatarColor }}
                    />
                    {e.user.displayName}
                  </span>
                  <span className="text-sm font-semibold">{e.xp} XP</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <Link
        href={`${base}/boards`}
        className="inline-block rounded bg-black px-4 py-2 text-white"
      >
        Buka daftar board
      </Link>
    </div>
  );
}