"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { formatWaktu, pesanError, toApiError } from "@/lib/helpers";
import type { LogItem, LogResponse } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";

const ACTION_LABEL: Record<string, string> = {
  "member.joined": "Anggota bergabung",
  "member.left": "Anggota keluar",
  "member.role_changed": "Role diubah",
  "board.created": "Board dibuat",
  "board.archived": "Board diarsipkan",
  "task.created": "Tugas dibuat",
  "task.moved": "Tugas dipindah",
  "task.thrown": "Tugas dilempar",
  "task.caught": "Tugas ditangkap",
  "task.deleted": "Tugas dihapus",
  "nudge.sent": "Colek terkirim",
  "plan.changed": "Paket diubah",
  "quota.blocked": "Kuota menolak aksi",
  "access.denied": "Akses ditolak",
};

// ringkasan isi meta supaya mudah dibaca
function ringkas(it: LogItem): string {
  const m = it.meta ?? {};
  const bagian: string[] = [];
  if (typeof m.title === "string") bagian.push(`"${m.title}"`);
  if (typeof m.from === "string" && typeof m.to === "string")
    bagian.push(`${m.from} → ${m.to}`);
  if (typeof m.path === "string") bagian.push(m.path);
  if (bagian.length === 0 && Object.keys(m).length > 0)
    return JSON.stringify(m);
  return bagian.join(" · ");
}

export default function LogPage() {
  const { slug } = useParams<{ slug: string }>();
  const [action, setAction] = useState("");
  const [items, setItems] = useState<LogItem[]>([]);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [moreError, setMoreError] = useState("");

  const fetchPage = useCallback(
    async (cursor: number | null) => {
      const params = new URLSearchParams({ limit: "50" });
      if (cursor !== null) params.set("cursor", String(cursor));
      if (action) params.set("action", action);
      return api<LogResponse>(`/o/${slug}/log?${params.toString()}`);
    },
    [slug, action]
  );

  useEffect(() => {
    let batal = false;
    setLoading(true);
    setError(null);
    setMoreError("");

    fetchPage(null)
      .then((res) => {
        if (batal) return;
        setItems(res.items);
        setNextCursor(res.nextCursor ?? null);
      })
      .catch((err) => {
        if (batal) return;
        setItems([]);
        setNextCursor(null);
        setError(toApiError(err));
      })
      .finally(() => {
        if (!batal) setLoading(false);
      });

    return () => {
      batal = true;
    };
  }, [fetchPage]);

  async function muatLagi() {
    if (nextCursor === null) return;
    setLoadingMore(true);
    setMoreError("");
    try {
      const res = await fetchPage(nextCursor);
      setItems((prev) => [...prev, ...res.items]);
      setNextCursor(res.nextCursor ?? null);
    } catch (err) {
      setMoreError(pesanError(err));
    } finally {
      setLoadingMore(false);
    }
  }

  if (error?.status === 404) return <TidakDitemukan />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Log aktivitas</h1>
        <select
          value={action}
          onChange={(e) => setAction(e.target.value)}
          className="rounded border p-1 text-sm"
        >
          <option value="">Semua aksi</option>
          {Object.entries(ACTION_LABEL).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {loading && <p>Memuat...</p>}
      {error && <p className="text-red-600">{error.message}</p>}

      {!loading && !error && items.length === 0 && (
        <p className="text-sm text-gray-600">Belum ada aktivitas.</p>
      )}

      <ul className="space-y-2">
        {items.map((it) => {
          const bahaya = it.action === "access.denied";
          const peringatan = it.action === "quota.blocked";
          const detail = ringkas(it);
          return (
            <li
              key={it.id}
              className={`rounded-lg border p-3 text-sm ${
                bahaya
                  ? "border-red-300 bg-red-50"
                  : peringatan
                  ? "border-amber-300 bg-amber-50"
                  : ""
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">
                  {ACTION_LABEL[it.action] ?? it.action}
                </span>
                <span className="text-xs text-gray-600">
                  {formatWaktu(it.createdAt)}
                </span>
              </div>
              <p className="text-xs text-gray-600">
                {it.actor ? it.actor.displayName : "Sistem"}
                {detail && ` · ${detail}`}
              </p>
            </li>
          );
        })}
      </ul>

      {moreError && <p className="text-sm text-red-600">{moreError}</p>}

      {nextCursor !== null && (
        <button
          onClick={muatLagi}
          disabled={loadingMore}
          className="rounded border px-4 py-2 text-sm disabled:opacity-50"
        >
          {loadingMore ? "Memuat..." : "Muat lebih banyak"}
        </button>
      )}
    </div>
  );
}