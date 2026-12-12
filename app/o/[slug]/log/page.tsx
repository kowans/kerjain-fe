"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import {
  ACTION_LABEL,
  formatWaktu,
  pesanError,
  ringkas,
  toApiError,
} from "@/lib/helpers";
import { Kosong, KotakError, Memuat } from "@/components/Status";
import type { LogItem, LogResponse } from "@/lib/types";
import Pilihan from "@/components/Pilihan";
import TidakDitemukan from "@/components/TidakDitemukan";

export default function LogPage() {
  const { slug } = useParams<{ slug: string }>();
  const [action, setAction] = useState("");
  const [items, setItems] = useState<LogItem[]>([]);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [moreError, setMoreError] = useState("");
  const [ulang, setUlang] = useState(0);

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
  }, [fetchPage, ulang]);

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold">Log aktivitas</h1>
          <p className="text-sm text-[var(--mute)]">
            Catatan semua yang terjadi di organisasi ini, dari yang terbaru.
          </p>
        </div>
        <Pilihan
          value={action}
          onChange={setAction}
          label="Saring jenis aktivitas"
          rata="end"
          className="w-full sm:w-72"
          options={[
            { value: "", label: "Semua aktivitas" },
            ...Object.entries(ACTION_LABEL).map(([k, label]) => ({
              value: k,
              label,
            })),
          ]}
        />
      </div>

      {loading && <Memuat />}
      {error && (
        <KotakError pesan={error.message} onRetry={() => setUlang((n) => n + 1)} />
      )}

      {!loading && !error && items.length === 0 && (
        <Kosong
          judul={action ? "Tidak ada aktivitas jenis ini" : "Belum ada aktivitas"}
          isi={
            action
              ? "Coba pilih jenis aktivitas lain, atau tampilkan semuanya."
              : "Begitu ada yang membuat board, menambah tugas, atau bergabung, catatannya muncul di sini."
          }
          aksi={
            action
              ? { label: "Tampilkan semua", onClick: () => setAction("") }
              : undefined
          }
        />
      )}

      <ul className="space-y-2">
        {items.map((it) => {
          const bahaya = it.action === "access.denied";
          const peringatan = it.action === "quota.blocked";
          const detail = ringkas(it);
          return (
            <li
              key={it.id}
              className={`rounded-lg border px-4 py-3 text-sm ${
                bahaya
                  ? "border-[#e7b4b8] bg-[#fbe9ea]"
                  : peringatan
                  ? "border-[#d9bfb2] bg-[#f5ebe6]"
                  : "border-[var(--line)] bg-white"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`font-semibold ${
                    bahaya ? "text-[#a3262f]" : ""
                  }`}
                >
                  {ACTION_LABEL[it.action] ?? it.action}
                </span>
                <span className="text-xs text-[var(--mute)]">
                  {formatWaktu(it.createdAt)}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--mute)]">
                {it.actor ? it.actor.displayName : "Sistem"}
                {detail && ` · ${detail}`}
              </p>
            </li>
          );
        })}
      </ul>

      {moreError && (
        <p className="text-sm font-medium text-[#a3262f]">{moreError}</p>
      )}

      {nextCursor !== null && (
        <button
          onClick={muatLagi}
          disabled={loadingMore}
          className="btn btn-outline disabled:opacity-50"
        >
          {loadingMore ? "Mengambil..." : "Tampilkan yang lebih lama"}
        </button>
      )}
    </div>
  );
}