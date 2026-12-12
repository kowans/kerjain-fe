"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { toApiError } from "@/lib/helpers";
import type { RadarResponse } from "@/lib/types";
import Pilihan from "@/components/Pilihan";
import TidakDitemukan from "@/components/TidakDitemukan";
import Avatar from "@/components/Avatar";
import { Kosong, KotakError, Memuat, Pesan } from "@/components/Status";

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
  const [ulang, setUlang] = useState(0);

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
  }, [slug, from, days, ulang]);

  if (error?.status === 404) return <TidakDitemukan />;

  const dibatasi =
    error?.code === "FEATURE_NOT_IN_PLAN" || error?.code === "FORBIDDEN_ROLE";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold">Workload Radar</h1>
          <p className="max-w-[60ch] text-sm text-[var(--mute)]">
            Lihat siapa yang lagi kebanyakan tugas dalam beberapa hari ke
            depan. Angka di tiap kotak adalah jumlah tugas belum beres yang
            deadline-nya jatuh di hari itu.
          </p>
        </div>
        {!dibatasi && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setFrom(hariIniWib())}
            disabled={from === hariIniWib()}
            className="btn btn-ghost btn-sm disabled:opacity-50"
          >
            Hari ini
          </button>
          <input
            type="date"
            value={from}
            onChange={(e) => e.target.value && setFrom(e.target.value)}
            aria-label="Mulai dari tanggal"
            className="h-10 text-sm"
          />
          <Pilihan
            value={String(days)}
            onChange={(v) => setDays(Number(v))}
            label="Rentang hari"
            rata="end"
            className="w-28"
            options={[
              { value: "7", label: "7 hari" },
              { value: "14", label: "14 hari" },
            ]}
          />
        </div>
        )}
      </div>

      {loading && !data && <Memuat />}

      {error?.code === "FEATURE_NOT_IN_PLAN" && (
        <Pesan jenis="info">
          Workload Radar ada di paket Pro dan Kampus. Ketua bisa naik paket
          lewat{" "}
          <Link href={`/o/${slug}/settings`} className="font-semibold">
            Pengaturan
          </Link>
          .
        </Pesan>
      )}
      {error?.code === "FORBIDDEN_ROLE" && (
        <Pesan jenis="info">
          Radar cuma bisa dibuka oleh Ketua, BPH, dan Pembina. Kalau merasa
          tugasmu kebanyakan, coba ngobrol langsung sama BPH divisimu.
        </Pesan>
      )}
      {error && !dibatasi && (
        <KotakError pesan={error.message} onRetry={() => setUlang((n) => n + 1)} />
      )}

      {data && data.rows.length === 0 && (
        <Kosong judul="Belum ada anggota yang bisa dipantau" />
      )}

      {data && data.rows.length > 0 && (
        <div
          className={`card overflow-x-auto p-0 transition-opacity ${
            loading ? "opacity-50" : ""
          }`}
          aria-busy={loading}
        >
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
                <th className="px-4 py-3 text-center font-semibold">Total aktif</th>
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
                      {r.overload && <span className="chip chip-hot">Kewalahan</span>}
                    </span>
                  </td>
                  {r.perDay.map((n, i) => (
                    <td
                      key={i}
                      className="px-1 py-1.5"
                      aria-label={`${r.user.displayName}, ${data.days[i]}: ${n} tugas`}
                    >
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
          <ul aria-label="Keterangan warna" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--mute)]">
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
              Kewalahan
            </li>
          </ul>
          <p className="text-xs text-[var(--mute)]">
            Dianggap kewalahan kalau pegang lebih dari{" "}
            {data.overloadThreshold} tugas aktif. Tugas tanpa deadline tidak
            muncul di kotak harian, tapi tetap dihitung di &quot;Total
            aktif&quot;.
          </p>
        </div>
      )}
    </div>
  );
}