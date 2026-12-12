import type { Metadata } from "next";
import Link from "next/link";
import PublicHeader from "@/components/PublicHeader";

export const metadata: Metadata = {
  title: "Harga | Kerjain",
  description: "Harga paket Kerjain: Free, Pro, dan Kampus.",
};

type Paket = {
  nama: string;
  harga: string;
  catatan: string;
  fitur: string[];
  cta: string;
  utama?: boolean;
};

const PAKET: Paket[] = [
  {
    nama: "Free",
    harga: "Rp0",
    catatan: "Pas buat UKM dan komunitas kecil.",
    fitur: [
      "2 board aktif",
      "15 anggota",
      "Kanban, XP, leaderboard, colek",
      "Activity log 7 hari",
    ],
    cta: "Mulai gratis",
  },
  {
    nama: "Pro",
    harga: "Rp49.000",
    catatan: "Buat himpunan dan BEM yang perlu tahu siapa lagi kewalahan.",
    fitur: [
      "10 board aktif",
      "60 anggota",
      "Semua fitur Free",
      "Workload Radar, badge, Mode Panik",
      "Activity log 30 hari",
    ],
    cta: "Daftar, lalu pilih Pro",
    utama: true,
  },
  {
    nama: "Kampus",
    harga: "Rp149.000",
    catatan: "Buat organisasi besar yang rutin lapor ke dosen pembina.",
    fitur: [
      "Board tak terbatas",
      "300 anggota",
      "Semua fitur Pro",
      "Link tamu untuk pembina, rekap acara",
      "Activity log 90 hari",
    ],
    cta: "Daftar, lalu pilih Kampus",
  },
];

// baris perbandingan: nilai string = teks, true = ada, false = tidak ada
const BANDING: { label: string; nilai: [string | boolean, string | boolean, string | boolean] }[] = [
  { label: "Board aktif", nilai: ["2", "10", "Tak terbatas"] },
  { label: "Anggota", nilai: ["15", "60", "300"] },
  { label: "Activity log", nilai: ["7 hari", "30 hari", "90 hari"] },
  { label: "Kanban, XP, leaderboard, colek", nilai: [true, true, true] },
  { label: "Workload Radar", nilai: [false, true, true] },
  { label: "Badge", nilai: [false, true, true] },
  { label: "Mode Panik", nilai: [false, true, true] },
  { label: "Link tamu untuk pembina", nilai: [false, false, true] },
  { label: "Rekap acara", nilai: [false, false, true] },
];

function Centang() {
  return (
    <span
      aria-hidden="true"
      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--aloe)] text-xs font-bold text-[var(--ok-text)]"
    >
      ✓
    </span>
  );
}

function Sel({ v }: { v: string | boolean }) {
  if (v === true)
    return (
      <span className="inline-flex justify-center">
        <Centang />
        <span className="sr-only">Ya</span>
      </span>
    );
  if (v === false)
    return (
      <span className="text-[var(--mute)]">
        <span aria-hidden="true">–</span>
        <span className="sr-only">Tidak</span>
      </span>
    );
  return <span className="font-medium">{v}</span>;
}

export default function HargaPage() {
  return (
    <div className="min-h-screen">
      <PublicHeader />

      <main className="w-full space-y-12 px-6 py-12 md:px-10">
        <div className="space-y-3">
          <h1 className="max-w-[20ch] text-4xl font-extrabold md:text-5xl">
            Pilih paket yang pas buat organisasimu
          </h1>
          <p className="max-w-[60ch] text-[var(--mute)]">
            Semua paket bisa langsung dipakai setelah daftar. Mulai dari Free
            dulu juga boleh, nanti tinggal naik paket di menu Pengaturan
            kapan pun kamu butuh.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {PAKET.map((p) => (
            <section
              key={p.nama}
              className={`card flex flex-col space-y-5 ${
                p.utama ? "border-2 border-[var(--wine)]" : ""
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-[family-name:var(--font-body)] text-xl font-bold">
                    {p.nama}
                  </h2>
                  {p.utama && <span className="chip chip-hot">Disarankan</span>}
                </div>
                <p className="text-sm text-[var(--mute)]">{p.catatan}</p>
              </div>

              <p className="font-[family-name:var(--font-display)] text-3xl font-extrabold">
                {p.harga}
                {p.harga !== "Rp0" && (
                  <span className="font-[family-name:var(--font-body)] text-sm font-medium text-[var(--mute)]">
                    {" "}
                    /bulan
                  </span>
                )}
              </p>

              <ul className="flex-1 space-y-2 text-sm">
                {p.fitur.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Centang />
                    {f}
                  </li>
                ))}
              </ul>

              <Link
                href="/daftar"
                className={`btn w-full ${p.utama ? "" : "btn-outline"}`}
              >
                {p.cta}
              </Link>
            </section>
          ))}
        </div>

        <section className="space-y-4">
          <h2 className="font-[family-name:var(--font-body)] text-2xl font-bold">
            Perbandingan paket
          </h2>
          <div className="card overflow-x-auto p-0">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--bg)] text-left">
                  <th className="px-4 py-3 font-semibold">Fitur</th>
                  {PAKET.map((p) => (
                    <th
                      key={p.nama}
                      className="px-4 py-3 text-center font-semibold"
                    >
                      {p.nama}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {BANDING.map((b) => (
                  <tr
                    key={b.label}
                    className="border-b border-[var(--line)] last:border-0"
                  >
                    <td className="px-4 py-3">{b.label}</td>
                    {b.nilai.map((v, i) => (
                      <td key={i} className="px-4 py-3 text-center">
                        <Sel v={v} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-[var(--mute)]">
            Catatan: harga di atas hanya simulasi untuk keperluan tugas kuliah,
            tidak ada pembayaran sungguhan.
          </p>
        </section>
      </main>
    </div>
  );
}