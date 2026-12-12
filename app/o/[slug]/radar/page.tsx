"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { toApiError } from "@/lib/helpers";
import type { RadarResponse } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";
import Avatar from "@/components/Avatar";

// tanggal hari ini dalam WIB, format YYYY-MM-DD
function hariIniWib(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
}

// warna sel heatmap: kosong, ringan, sedang, overload
function warnaSel(n: number, batas: number): string {
  if (n === 0) return "bg-[var(--bg)] text-[var(--mute)]";
  if (n <= batas / 2) return "bg-[var(--aloe)]";
  if (n <= batas) return "bg-[var(--mocha)]";
  return "bg-[var(--wine)] font-bold text-white";
}

export default function RadarPage() {
  const { slug } = useParams<{ slug: string }>();
  const [from, setFrom] = useState(hariIniWib());
  const [days, setDays] = useState(7);
  const [data, setData] = useState<RadarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    let batal = false;
    setLoading(true);
    setError(null);

    api<RadarResponse>(`/o/${slug}/radar?from=${from}&days=${days}`)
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
  }, [slug, from, days]);

  if (error?.status === 404) return <TidakDitemukan />;

  const dibatasi =
    error?.code === "FEATURE_NOT_IN_PLAN" || error?.code === "FORBIDDEN_ROLE";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold">Workload Radar</h1>
          <p className="max-w-[60ch] text-sm text-[var(--mute)]">
            Jumlah tugas belum beres per anggota, dihitung dari deadline tiap
            hari.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={from}
            onChange={(e) => e.target.value && setFrom(e.target.value)}
            aria-label="Mulai dari tanggal"
            className="h-10 text-sm"
          />
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            aria-label="Rentang hari"
            className="h-10 text-sm"
          >
            <option value={7}>7 hari</option>
            <option value={14}>14 hari</option>
          </select>
        </div>
      </div>

      {loading && <p className="text-[var(--mute)]">Memuat...</p>}

      {error?.code === "FEATURE_NOT_IN_PLAN" && (
        <p className="rounded-lg border border-[#d9bfb2] bg-[#f5ebe6] px-4 py-3 text-sm">
          Workload Radar tidak termasuk paket organisasi ini. Upgrade ke Pro di{" "}
          <Link href={`/o/${slug}/settings`} className="font-semibold">
            Pengaturan
          </Link>
          .
        </p>
      )}
      {error?.code === "FORBIDDEN_ROLE" && (
        <p className="rounded-lg border border-[#d9bfb2] bg-[#f5ebe6] px-4 py-3 text-sm">
          Radar hanya bisa dilihat oleh Ketua, BPH, dan Pembina.
        </p>
      )}
      {error && !dibatasi && <p className="text-[#a3262f]">{error.message}</p>}

      {data && data.rows.length === 0 && (
        <p className="text-sm text-[var(--mute)]">Belum ada anggota.</p>
      )}

      {data && data.rows.length > 0 && (
        <div className="card overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] bg-[var(--bg)] text-left">
                <th className="px-4 py-3 font-semibold">Anggota</th>
                {data.days.map((d) => (
                  <th
                    key={d}
                    className="px-1 py-3 text-center text-xs font-semibold text-[var(--mute)]"
                  >
                    {d.slice(8, 10)}/{d.slice(5, 7)}
                  </th>
                ))}
                <th className="px-4 py-3 text-center font-semibold">Aktif</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr
                  key={r.user.id}
                  className="border-b border-[var(--line)] last:border-0"
                >
                  <td className="px-4 py-2">
                    <span className="flex items-center gap-3">
                      <Avatar
                        name={r.user.displayName}
                        color={r.user.avatarColor}
                        size="sm"
                      />
                      <span className="font-medium">{r.user.displayName}</span>
                      {r.overload && <span className="chip chip-hot">Overload</span>}
                    </span>
                  </td>
                  {r.perDay.map((n, i) => (
                    <td key={i} className="px-1 py-1.5">
                      <div
                        className={`flex h-9 items-center justify-center rounded-md ${warnaSel(
                          n,
                          data.overloadThreshold
                        )}`}
                      >
                        {n}
                      </div>
                    </td>
                  ))}
                  <td
                    className={`px-4 py-2 text-center font-semibold ${
                      r.overload ? "text-[var(--wine)]" : ""
                    }`}
                  >
                    {r.activeTotal}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && (
        <div className="space-y-2">
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--mute)]">
            <li className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-[var(--aloe)]" />
              Ringan
            </li>
            <li className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-[var(--mocha)]" />
              Sedang
            </li>
            <li className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-[var(--wine)]" />
              Overload
            </li>
          </ul>
          <p className="text-xs text-[var(--mute)]">
            Overload = lebih dari {data.overloadThreshold} tugas aktif. Tugas
            tanpa deadline hanya masuk kolom &quot;Aktif&quot;.
          </p>
        </div>
      )}
    </div>
  );
}