"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ApiError } from "@/lib/api";
import type { GuestBoardResponse } from "@/lib/types";
import Logo from "@/components/Logo";
import Avatar from "@/components/Avatar";
import { formatTanggal, labelHari } from "@/lib/helpers";
import { Memuat } from "@/components/Status";

// halaman publik: tidak memakai api() karena tanpa token login
async function ambilTamu(token: string): Promise<GuestBoardResponse> {
  const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
  let res: Response;
  try {
    res = await fetch(`${base}/guest/${encodeURIComponent(token)}`, {
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new ApiError(
      0,
      "INTERNAL",
      "Server belum bisa dihubungi. Cek koneksi internetmu, lalu muat ulang halaman ini."
    );
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      (body?.error?.code ?? "INTERNAL") as ApiError["code"],
      body?.error?.message ?? "Ada yang tidak beres. Coba muat ulang sebentar lagi."
    );
  }
  return res.json();
}

function TamuIsi() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<GuestBoardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    let batal = false;
    setLoading(true);
    setError(null);

    ambilTamu(token)
      .then((res) => {
        if (!batal) setData(res);
      })
      .catch((err) => {
        if (!batal) {
          setData(null);
          setError(
            err instanceof ApiError
              ? err
              : new ApiError(0, "INTERNAL", "Ada yang tidak beres. Coba muat ulang sebentar lagi.")
          );
        }
      })
      .finally(() => {
        if (!batal) setLoading(false);
      });

    return () => {
      batal = true;
    };
  }, [token]);

  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--line)] bg-white">
        <div className="flex h-20 w-full items-center gap-4 px-6 md:px-10">
          <Logo />
          <span className="chip ml-auto">Mode tamu · hanya bisa melihat</span>
        </div>
      </header>

      <main className="w-full space-y-6 px-6 py-8 md:px-10">
        {loading && <Memuat teks="Membuka papan..." />}

        {error && (
          <div className="card max-w-xl space-y-3">
            <h1 className="text-2xl font-extrabold">
              {error.status === 404
                ? "Link ini sudah tidak aktif"
                : "Papannya belum bisa dibuka"}
            </h1>
            <p className="text-sm text-[var(--mute)]">
              {error.status === 404
                ? "Mungkin link-nya salah salin, atau sudah diganti oleh pengurus. Coba minta link terbaru ke Ketua atau BPH organisasinya."
                : error.message}
            </p>
            <Link href="/" className="btn btn-outline w-fit">
              Kenalan dengan Kerjain
            </Link>
          </div>
        )}

        {data && (
          <>
            <div className="space-y-2">
              <p className="text-sm text-[var(--mute)]">{data.org.name}</p>
              <h1 className="text-3xl font-extrabold">{data.board.name}</h1>
              <div className="flex flex-wrap items-center gap-2">
                {data.board.eventName && (
                  <p className="text-sm text-[var(--mute)]">
                    {data.board.eventName}
                    {data.board.eventDate &&
                      ` · ${formatTanggal(data.board.eventDate)}`}
                    {labelHari(data.board.daysLeft) &&
                      ` · ${labelHari(data.board.daysLeft)?.toLowerCase()}`}
                  </p>
                )}
                {data.board.panicMode && (
                  <span className="chip chip-hot">Mode Panik</span>
                )}
              </div>
            </div>

            <div className="grid auto-cols-[minmax(272px,1fr)] grid-flow-col gap-5 overflow-x-auto pb-4">
              {data.columns.map((c) => (
                <section
                  key={c.key}
                  className={`min-h-[200px] space-y-3 rounded-xl p-3 ${
                    data.board.panicMode ? "bg-[#f3d9dd]" : "bg-[var(--soft)]"
                  }`}
                >
                  <h2 className="flex items-center justify-between px-1 font-[family-name:var(--font-body)] text-sm font-bold">
                    {c.label}
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-[var(--mute)]">
                      {c.tasks.length}
                    </span>
                  </h2>

                  {c.tasks.length === 0 && (
                    <p className="rounded-lg border border-dashed border-[#c9bcb6] p-4 text-center text-xs text-[var(--mute)]">
                      Belum ada tugas.
                    </p>
                  )}

                  {c.tasks.map((t) => (
                    <article
                      key={t.id}
                      className="space-y-2 rounded-lg border border-[var(--line)] bg-white p-4 text-sm shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-semibold leading-snug">{t.title}</p>
                        <span
                          className="shrink-0 rounded-md border border-[var(--ink)] px-1.5 text-xs font-bold"
                          title={`Ukuran ${t.size}`}
                        >
                          {t.size}
                        </span>
                      </div>

                      {(t.hot || t.late) && (
                        <div className="flex flex-wrap gap-1">
                          {t.hot && <span className="chip chip-hot">Segera</span>}
                          {t.late && <span className="chip chip-hot">Telat</span>}
                        </div>
                      )}

                      {t.description && (
                        <p className="text-xs leading-relaxed text-[var(--mute)]">
                          {t.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--mute)]">
                        {t.assignee ? (
                          <span className="flex items-center gap-1.5">
                            <Avatar
                              name={t.assignee.displayName}
                              color={t.assignee.avatarColor}
                              size="sm"
                            />
                            {t.assignee.displayName}
                          </span>
                        ) : (
                          <span>Belum ada PJ</span>
                        )}
                        {t.dueDate && (
                          <span>Deadline {formatTanggal(t.dueDate)}</span>
                        )}
                      </div>
                    </article>
                  ))}
                </section>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function TamuPage() {
  return (
    <Suspense
      fallback={
        <div className="px-6">
          <Memuat />
        </div>
      }
    >
      <TamuIsi />
    </Suspense>
  );
}