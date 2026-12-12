"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import type { TenantHome } from "@/lib/types";
import {
  COL_LABEL,
  formatTanggal,
  labelHari,
  ROLE_LABEL,
  toApiError,
} from "@/lib/helpers";
import Avatar from "@/components/Avatar";
import { KotakError, Memuat } from "@/components/Status";
import TidakDitemukan from "@/components/TidakDitemukan";

export default function BerandaPage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<TenantHome | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api<TenantHome>(`/o/${slug}`));
    } catch (err) {
      setData(null);
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Memuat />;

  // organisasi bukan milik user atau slug tidak ada
  if (error?.status === 404) return <TidakDitemukan />;
  if (error) return <KotakError pesan={error.message} onRetry={load} />;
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
              {data.unreadNotifications} colekan belum dibaca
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
              ? `H-${data.nextEvent.daysLeft}`
              : data.nextEvent.daysLeft === 0
              ? "Hari H!"
              : "Sudah lewat"}
          </p>
          <p className="text-sm text-[#f1d9dd]">
            {formatTanggal(data.nextEvent.eventDate)}
            {data.nextEvent.daysLeft > 0 &&
              ` · ${labelHari(data.nextEvent.daysLeft)?.toLowerCase()}`}
            {" · buka papannya →"}
          </p>
        </Link>
      ) : (
        <section className="card">
          <h2 className="mb-1 font-[family-name:var(--font-body)] text-sm font-bold text-[var(--mute)]">
            Acara terdekat
          </h2>
          <p className="text-sm text-[var(--mute)]">
            Belum ada acara yang dijadwalkan. Isi tanggal acara waktu membuat
            board, nanti hitung mundurnya muncul di sini.
          </p>
          <Link
            href={`${base}/boards`}
            className="mt-3 inline-block text-sm font-semibold"
          >
            Ke daftar board
          </Link>
        </section>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* tugas saya */}
        <section className="card space-y-4">
          <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
            Tugasku
          </h2>
          {data.myTasks.length === 0 ? (
            <p className="text-sm text-[var(--mute)]">
              Lagi nggak pegang tugas apa-apa. Kalau mau bantu, cek kolom
              Butuh Bantuan di board.
            </p>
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
                      {t.dueDate && ` · ${formatTanggal(t.dueDate)}`}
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
            <p className="text-sm text-[var(--mute)]">
              Belum ada yang dapat XP minggu ini. Beresin satu tugas dan
              namamu bisa nongol di sini.
            </p>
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
                    <Avatar
                      name={e.user.displayName}
                      color={e.user.avatarColor}
                      size="sm"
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
        Lihat semua board
      </Link>
    </div>
  );
}