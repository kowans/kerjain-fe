import Link from "next/link";
import PublicHeader from "@/components/PublicHeader";
import Logo from "@/components/Logo";

const FITUR = [
  {
    judul: "Papan kanban",
    isi: "Empat kolom: Ide, Dikerjain, Review, Beres. Tiap kartu jelas siapa PJ-nya, seberapa berat, dan kapan harus selesai.",
  },
  {
    judul: "Hitung mundur ke hari H",
    isi: "Pasang tanggal acara, papan langsung menghitung H-berapa. Kartu yang deadline-nya mepet ditandai merah.",
  },
  {
    judul: "XP dan leaderboard",
    isi: "Tiap kartu yang beres menambah XP. Lumayan buat bikin rapat evaluasi lebih seru.",
  },
  {
    judul: "Workload Radar",
    isi: "Kelihatan siapa yang lagi kebanyakan tugas dan siapa yang masih longgar, jadi pembagian kerja bisa lebih adil.",
  },
  {
    judul: "Colek dan lempar tugas",
    isi: "Ingatkan teman tanpa harus spam grup. Kalau kewalahan, lempar kartumu ke kolom Butuh Bantuan biar ada yang ambil alih.",
  },
  {
    judul: "Mode Panik",
    isi: "Mulai H-3, papan berubah merah dan cuma menampilkan yang belum beres. Fokus ke yang penting saja.",
  },
];

const LANGKAH = [
  {
    judul: "Buat organisasi",
    isi: "Daftar, buat organisasi, lalu bagikan kode undangan ke grup panitia.",
  },
  {
    judul: "Ajak anggota",
    isi: "Anggota masuk pakai kode itu. Ketua tinggal atur role dan divisinya.",
  },
  {
    judul: "Buat board acara",
    isi: "Isi tanggal hari H, lalu pecah kerjaan jadi kartu lengkap dengan PJ dan deadline.",
  },
  {
    judul: "Geser sampai Beres",
    isi: "Kartu yang selesai memberi XP, menggeser posisi di leaderboard, dan bisa membuka badge.",
  },
  {
    judul: "Kawal sampai hari H",
    isi: "Cek Workload Radar, colek yang belum gerak, dan oper tugas dari yang sudah kewalahan.",
  },
];

const UNTUK = [
  {
    nama: "Himpunan dan BEM",
    isi: "Proker setahun dengan banyak divisi, dan pengurus perlu tahu siapa yang lagi keteteran.",
  },
  {
    nama: "Panitia acara",
    isi: "Satu board per acara, hitung mundur ke hari H, dan Mode Panik waktu sudah mepet.",
  },
  {
    nama: "UKM dan komunitas",
    isi: "Tim kecil yang butuh papan tugas sederhana. Paket Free sudah cukup.",
  },
];

// kartu kecil di mock papan
function KartuMock({
  judul,
  ukuran,
  hot,
  selesai,
}: {
  judul: string;
  ukuran: string;
  hot?: boolean;
  selesai?: boolean;
}) {
  return (
    <div className="space-y-2 rounded-lg border border-[var(--line)] bg-white p-3">
      <p
        className={`text-xs font-semibold leading-snug ${
          selesai ? "line-through" : ""
        }`}
      >
        {judul}
      </p>
      <div className="flex items-center gap-1.5">
        <span className="rounded border border-[var(--ink)] px-1 text-[10px] font-bold">
          {ukuran}
        </span>
        {hot && (
          <span className="rounded bg-[var(--wine)] px-1.5 text-[10px] font-bold text-white">
            Segera
          </span>
        )}
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen">
      <PublicHeader />

      <main>
        {/* hero */}
        <section className="bg-[var(--apricot)] text-[var(--ink)]">
          <div className="grid w-full items-center gap-10 px-6 py-14 md:grid-cols-2 md:px-10 md:py-20">
            <div className="space-y-6">
              <h1 className="text-4xl font-extrabold md:text-5xl">
                Kerjaan panitia rapi, deadline nggak bikin panik
              </h1>
              <p className="max-w-[48ch] text-lg">
                Papan tugas buat organisasi mahasiswa dan panitia acara. Semua
                kerjaan kelihatan di satu tempat, lengkap dengan hitung mundur
                ke hari H, jadi nggak perlu lagi tanya &ldquo;ini siapa yang
                pegang?&rdquo; di grup.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/daftar" className="btn">
                  Daftar gratis
                </Link>
                <Link href="/harga" className="btn btn-outline">
                  Lihat harga
                </Link>
              </div>
            </div>

            {/* mock papan, hiasan saja */}
            <div
              aria-hidden="true"
              className="overflow-hidden rounded-2xl border-2 border-[var(--ink)] bg-white shadow-xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
                <span className="text-sm font-bold">Festival Budaya 2026</span>
                <span className="rounded-lg bg-[var(--wine)] px-3 py-1 text-sm font-bold text-[var(--aloe)]">
                  H-12
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3">
                <div className="space-y-2 rounded-lg bg-[var(--soft)] p-2">
                  <p className="px-1 text-xs font-bold">Dikerjain</p>
                  <KartuMock judul="Booking venue GOR kampus" ukuran="L" hot />
                  <KartuMock judul="Desain poster utama" ukuran="M" />
                </div>
                <div className="space-y-2 rounded-lg bg-[var(--soft)] p-2">
                  <p className="px-1 text-xs font-bold">Review</p>
                  <KartuMock judul="Proposal sponsor bank" ukuran="L" />
                </div>
                <div className="hidden space-y-2 rounded-lg bg-[var(--soft)] p-2 sm:block">
                  <p className="px-1 text-xs font-bold">Beres</p>
                  <KartuMock judul="Rapat kickoff" ukuran="S" selesai />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* fitur */}
        <section className="w-full space-y-8 px-6 py-16 md:px-10">
          <h2 className="max-w-[24ch] text-3xl font-extrabold md:text-4xl">
            Yang biasanya bikin repot, kami rapikan
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FITUR.map((f) => (
              <div key={f.judul} className="card space-y-2">
                <h3 className="font-[family-name:var(--font-body)] text-lg font-bold">
                  {f.judul}
                </h3>
                <p className="text-sm text-[var(--mute)]">{f.isi}</p>
              </div>
            ))}
          </div>
        </section>

        {/* cara kerja */}
        <section className="bg-[var(--soft)]">
          <div className="w-full space-y-8 px-6 py-16 md:px-10">
            <h2 className="text-3xl font-extrabold md:text-4xl">
              Cara pakainya
            </h2>
            <ol className="grid gap-4 md:grid-cols-5">
              {LANGKAH.map((l, i) => (
                <li key={l.judul} className="card space-y-2 p-4">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--wine)] text-sm font-extrabold text-white">
                    {i + 1}
                  </span>
                  <h3 className="font-[family-name:var(--font-body)] font-bold">
                    {l.judul}
                  </h3>
                  <p className="text-sm text-[var(--mute)]">{l.isi}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* untuk siapa */}
        <section className="w-full space-y-8 px-6 py-16 md:px-10">
          <h2 className="text-3xl font-extrabold md:text-4xl">Cocok buat siapa?</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {UNTUK.map((u) => (
              <div key={u.nama} className="card space-y-2">
                <h3 className="font-[family-name:var(--font-body)] text-lg font-bold">
                  {u.nama}
                </h3>
                <p className="text-sm text-[var(--mute)]">{u.isi}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ajakan akhir */}
        <section className="bg-[var(--wine)] text-white">
          <div className="flex w-full flex-wrap items-center justify-between gap-6 px-6 py-14 md:px-10">
            <div className="space-y-2">
              <h2 className="max-w-[24ch] text-3xl font-extrabold">
                Coba gratis dulu, upgrade kalau perlu
              </h2>
              <p className="text-[#f1d9dd]">
                Paket Free sudah dapat 2 board aktif dan 15 anggota.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/daftar"
                className="btn bg-white text-[var(--ink)] hover:bg-[var(--soft)]"
              >
                Daftar gratis
              </Link>
              <Link
                href="/masuk"
                className="btn border-white bg-transparent text-white hover:bg-[#561a2a]"
              >
                Sudah punya akun? Masuk
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--line)] bg-white">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-6 py-6 text-sm text-[var(--mute)] md:px-10">
          <Logo className="text-2xl" />
          <span>Papan tugas buat organisasi dan kepanitiaan.</span>
        </div>
      </footer>
    </div>
  );
}