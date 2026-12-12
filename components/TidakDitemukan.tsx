import Link from "next/link";

export default function TidakDitemukan({
  pesan = "Mungkin link-nya salah ketik, datanya sudah dihapus, atau kamu memang belum jadi anggota di sini.",
}: {
  pesan?: string;
}) {
  return (
    <div className="mx-auto max-w-md space-y-4 py-20 text-center">
      <p className="font-[family-name:var(--font-display)] text-7xl font-extrabold text-[var(--wine)]">
        404
      </p>
      <h1 className="text-2xl font-extrabold">Halaman ini nggak ketemu</h1>
      <p className="text-sm text-[var(--mute)]">{pesan}</p>
      <Link href="/orgs" className="btn">
        Balik ke daftar organisasi
      </Link>
    </div>
  );
}