import Link from "next/link";

export default function TidakDitemukan({
  pesan = "Halaman atau data yang kamu cari tidak ada, atau kamu tidak punya akses ke sana.",
}: {
  pesan?: string;
}) {
  return (
    <div className="mx-auto max-w-md space-y-3 py-16 text-center">
      <p className="text-5xl font-bold">404</p>
      <h1 className="text-xl font-semibold">Tidak ditemukan</h1>
      <p className="text-sm text-gray-600">{pesan}</p>
      <Link
        href="/orgs"
        className="inline-block rounded bg-black px-4 py-2 text-sm text-white"
      >
        Kembali ke daftar organisasi
      </Link>
    </div>
  );
}