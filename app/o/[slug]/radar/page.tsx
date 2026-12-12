"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { toApiError } from "@/lib/helpers";
import type { RadarResponse } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";

// tanggal hari ini dalam WIB, format YYYY-MM-DD
function hariIniWib(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
}

function warnaSel(n: number, batas: number): string {
  if (n === 0) return "text-gray-300";
  if (n <= batas / 2) return "bg-green-100";
  if (n <= batas) return "bg-amber-100";
  return "bg-red-200 font-semibold";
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Workload Radar</h1>
          <p className="text-sm text-gray-600">
            Jumlah tugas belum beres per anggota, dihitung dari deadline tiap
            hari.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <input
            type="date"
            value={from}
            onChange={(e) => e.target.value && setFrom(e.target.value)}
            className="rounded border p-1"
          />
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded border p-1"
          >
            <option value={7}>7 hari</option>
            <option value={14}>14 hari</option>
          </select>
        </div>
      </div>

      {loading && <p>Memuat...</p>}

      {error?.code === "FEATURE_NOT_IN_PLAN" && (
        <p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm">
          Workload Radar tidak termasuk paket organisasi ini. Upgrade ke Pro
          di{" "}
          <Link href={`/o/${slug}/settings`} className="underline">
            Pengaturan
          </Link>
          .
        </p>
      )}
      {error?.code === "FORBIDDEN_ROLE" && (
        <p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm">
          Radar hanya bisa dilihat oleh Ketua, BPH, dan Pembina.
        </p>
      )}
      {error &&
        error.code !== "FEATURE_NOT_IN_PLAN" &&
        error.code !== "FORBIDDEN_ROLE" && (
          <p className="text-red-600">{error.message}</p>
        )}

      {data && (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-left">
                <th className="p-2">Anggota</th>
                {data.days.map((d) => (
                  <th key={d} className="p-2 text-center text-xs">
                    {d.slice(8, 10)}/{d.slice(5, 7)}
                  </th>
                ))}
                <th className="p-2 text-center">Aktif</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.user.id} className="border-b last:border-0">
                  <td className="p-2">
                    <span className="flex items-center gap-2">
                      <span
                        className="inline-block h-5 w-5 rounded-full"
                        style={{ backgroundColor: r.user.avatarColor }}
                      />
                      {r.user.displayName}
                      {r.overload && (
                        <span className="rounded bg-red-100 px-1.5 text-xs text-red-700">
                          Overload
                        </span>
                      )}
                    </span>
                  </td>
                  {r.perDay.map((n, i) => (
                    <td
                      key={i}
                      className={`p-2 text-center ${warnaSel(
                        n,
                        data.overloadThreshold
                      )}`}
                    >
                      {n}
                    </td>
                  ))}
                  <td
                    className={`p-2 text-center ${
                      r.overload ? "font-bold text-red-700" : ""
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
        <p className="text-xs text-gray-600">
          Overload = lebih dari {data.overloadThreshold} tugas aktif. Tugas
          tanpa deadline hanya masuk kolom &quot;Aktif&quot;.
        </p>
      )}
    </div>
  );
}