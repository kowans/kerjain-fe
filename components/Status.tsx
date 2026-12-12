"use client";

import Link from "next/link";

// komponen kecil untuk keadaan loading, error, kosong, dan pesan singkat,
// supaya tampilannya sama di semua halaman

export function Memuat({ teks = "Sebentar, lagi dimuat..." }: { teks?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 py-6 text-sm text-[var(--mute)]"
    >
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--line)] border-t-[var(--wine)]"
      />
      {teks}
    </div>
  );
}

export function KotakError({
  pesan,
  onRetry,
  judul = "Gagal memuat",
}: {
  pesan: string;
  onRetry?: () => void;
  judul?: string;
}) {
  return (
    <div
      role="alert"
      className="max-w-xl space-y-3 rounded-xl border border-[#e7b4b8] bg-[#fbe9ea] px-5 py-4"
    >
      <div className="space-y-1">
        <p className="font-semibold text-[#a3262f]">{judul}</p>
        <p className="text-sm text-[var(--ink)]">{pesan}</p>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-outline btn-sm">
          Coba lagi
        </button>
      )}
    </div>
  );
}

export function Kosong({
  judul,
  isi,
  aksi,
}: {
  judul: string;
  isi?: React.ReactNode;
  aksi?: { label: string; href?: string; onClick?: () => void };
}) {
  return (
    <div className="space-y-2 rounded-xl border border-dashed border-[#c9bcb6] bg-white/60 px-6 py-8 text-center">
      <p className="font-semibold">{judul}</p>
      {isi && <p className="mx-auto max-w-[52ch] text-sm text-[var(--mute)]">{isi}</p>}
      {aksi &&
        (aksi.href ? (
          <Link href={aksi.href} className="btn btn-sm mt-2">
            {aksi.label}
          </Link>
        ) : (
          <button onClick={aksi.onClick} className="btn btn-sm mt-2">
            {aksi.label}
          </button>
        ))}
    </div>
  );
}

// pesan singkat: sukses (hijau), gagal (merah), info (krem)
export function Pesan({
  jenis,
  children,
  onTutup,
}: {
  jenis: "ok" | "error" | "info";
  children: React.ReactNode;
  onTutup?: () => void;
}) {
  const gaya =
    jenis === "ok"
      ? "border-[var(--calliste)] bg-[var(--soft)] text-[var(--ok-text)]"
      : jenis === "error"
      ? "border-[#e7b4b8] bg-[#fbe9ea] text-[#a3262f]"
      : "border-[#d9bfb2] bg-[#f5ebe6] text-[var(--ink)]";
  return (
    <div
      role={jenis === "error" ? "alert" : "status"}
      className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-2.5 text-sm font-medium ${gaya}`}
    >
      <div>{children}</div>
      {onTutup && (
        <button
          onClick={onTutup}
          aria-label="Tutup pesan"
          className="-mr-1 shrink-0 rounded px-1.5 leading-none opacity-70 hover:opacity-100"
        >
          ×
        </button>
      )}
    </div>
  );
}
