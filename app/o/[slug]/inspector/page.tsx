"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { formatWaktu, ROLE_LABEL, toApiError } from "@/lib/helpers";
import type { InspectorResponse } from "@/lib/types";
import { Memuat, Pesan } from "@/components/Status";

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
          ? "Halaman ini cuma aktif saat server berjalan dalam mode demo (DEMO_MODE=true). Bisa juga karena kamu bukan anggota organisasi ini."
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold">Isolation Inspector</h1>
          <p className="text-sm text-[var(--mute)]">
            Halaman demo untuk membuktikan data tiap organisasi terpisah.
            Database (lewat Row Level Security) hanya memperlihatkan baris
            milik organisasi yang sedang kamu buka.
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="btn btn-outline disabled:opacity-50"
        >
          {loading ? "Mengecek..." : "Cek ulang"}
        </button>
      </div>

      {loading && !data && <Memuat />}
      {pesan && <Pesan jenis="info">{pesan}</Pesan>}

      {data && (
        <>
          <section className="card space-y-2 text-sm">
            <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
              Kamu sedang dilihat sebagai
            </h2>
            <p>
              Organisasi: <b>{data.org.name}</b>
            </p>
            <p>
              Login sebagai: <b>{data.me.displayName}</b> (
              {ROLE_LABEL[data.me.role]})
            </p>
            <p>
              Role database:{" "}
              <span className="font-mono">{data.session.dbRole}</span>
            </p>
            <p>
              Tenant aktif di sesi database:{" "}
              <span className="font-mono">{data.session.appOrgId}</span>
            </p>
            <p>
              RLS:{" "}
              {data.session.rlsEnabled ? (
                <b className="text-[var(--ok-text)]">✓ aktif</b>
              ) : (
                <b className="text-[#a3262f]">✗ nonaktif</b>
              )}
            </p>
          </section>

          <section className="card space-y-5">
            <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
              Data yang kelihatan dibanding total di database
            </h2>
            {data.tables.map((t) => {
              const tersembunyi = Math.max(0, t.totalInDb - t.visible);
              const persen =
                t.totalInDb > 0 ? (t.visible / t.totalInDb) * 100 : 100;
              return (
                <div key={t.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-mono">{t.name}</span>
                    <span>
                      <b>{t.visible}</b> terlihat dari {t.totalInDb} baris
                    </span>
                  </div>
                  <div
                    className="h-2.5 w-full overflow-hidden rounded-full bg-[#f0c9cd]"
                    aria-hidden="true"
                  >
                    <div
                      className="h-2.5 rounded-full bg-[var(--calliste)]"
                      style={{ width: `${persen}%` }}
                    />
                  </div>
                  <p className="text-xs text-[var(--mute)]">
                    {tersembunyi > 0
                      ? `${tersembunyi} baris milik organisasi lain disembunyikan.`
                      : "Tidak ada baris milik organisasi lain di tabel ini."}
                  </p>
                </div>
              );
            })}
          </section>

          <section className="card space-y-2 text-sm">
            <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
              Percobaan akses ditolak terakhir
            </h2>
            {data.lastDenied ? (
              <>
                <p className="rounded-lg border border-[#e7b4b8] bg-[#fbe9ea] px-3 py-2 font-mono text-xs text-[#a3262f]">
                  {data.lastDenied.path}
                </p>
                <p className="text-xs text-[var(--mute)]">
                  Status {data.lastDenied.status} ·{" "}
                  {formatWaktu(data.lastDenied.at)}
                </p>
              </>
            ) : (
              <p className="text-xs text-[var(--mute)]">
                Belum ada yang mencoba membuka data organisasi lain.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}