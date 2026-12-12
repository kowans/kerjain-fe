"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { formatWaktu, ROLE_LABEL, toApiError } from "@/lib/helpers";
import type { InspectorResponse } from "@/lib/types";

export default function InspectorPage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<InspectorResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [pesan, setPesan] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setPesan("");
    try {
      const res = await api<InspectorResponse>(`/o/${slug}/_demo/inspector`);
      setData(res);
    } catch (err) {
      setData(null);
      const e = toApiError(err);
      setPesan(
        e.status === 404
          ? "Inspector tidak tersedia: mode demo belum menyala di server (DEMO_MODE=true), atau organisasi ini bukan milikmu."
          : e.message
      );
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Isolation Inspector</h1>
          <p className="text-sm text-gray-600">
            Bukti bahwa database membatasi data per tenant (Row Level
            Security).
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="rounded border px-3 py-1 text-sm disabled:opacity-50"
        >
          {loading ? "Memuat..." : "Muat ulang"}
        </button>
      </div>

      {pesan && (
        <p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm">
          {pesan}
        </p>
      )}

      {data && (
        <>
          <section className="space-y-1 rounded-xl border p-4 text-sm">
            <h2 className="font-semibold">Sesi saat ini</h2>
            <p>
              Organisasi: <b>{data.org.name}</b>
            </p>
            <p>
              Login sebagai: <b>{data.me.displayName}</b> (
              {ROLE_LABEL[data.me.role]})
            </p>
            <p>
              Role database: <span className="font-mono">{data.session.dbRole}</span>
            </p>
            <p>
              Tenant aktif di sesi database:{" "}
              <span className="font-mono">{data.session.appOrgId}</span>
            </p>
            <p>
              RLS:{" "}
              {data.session.rlsEnabled ? (
                <b className="text-green-700">✓ aktif</b>
              ) : (
                <b className="text-red-700">✗ nonaktif</b>
              )}
            </p>
          </section>

          <section className="space-y-3 rounded-xl border p-4">
            <h2 className="font-semibold">Baris yang terlihat vs total di database</h2>
            {data.tables.map((t) => {
              const tersembunyi = Math.max(0, t.totalInDb - t.visible);
              const persen =
                t.totalInDb > 0 ? (t.visible / t.totalInDb) * 100 : 100;
              return (
                <div key={t.name} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-mono">{t.name}</span>
                    <span>
                      <b>{t.visible}</b> terlihat dari {t.totalInDb} baris
                    </span>
                  </div>
                  <div className="h-2 w-full rounded bg-red-200">
                    <div
                      className="h-2 rounded bg-green-600"
                      style={{ width: `${persen}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-600">
                    {tersembunyi} baris milik tenant lain disembunyikan oleh
                    RLS.
                  </p>
                </div>
              );
            })}
          </section>

          <section className="space-y-1 rounded-xl border p-4 text-sm">
            <h2 className="font-semibold">Percobaan akses terakhir yang ditolak</h2>
            {data.lastDenied ? (
              <>
                <p className="font-mono text-xs">{data.lastDenied.path}</p>
                <p className="text-xs text-gray-600">
                  Status {data.lastDenied.status} ·{" "}
                  {formatWaktu(data.lastDenied.at)}
                </p>
              </>
            ) : (
              <p className="text-xs text-gray-600">
                Belum ada percobaan akses yang ditolak.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}