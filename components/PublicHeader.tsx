import Link from "next/link";
import Logo from "@/components/Logo";

// header untuk halaman publik (landing, harga): tanpa login, tanpa tenant
export default function PublicHeader() {
  return (
    <header className="border-b border-[var(--line)] bg-white">
      <div className="flex h-20 w-full items-center gap-5 px-6 md:px-10">
        <Link href="/" aria-label="Kerjain, ke beranda">
          <Logo />
        </Link>

        <nav className="ml-auto flex items-center gap-2">
          <Link
            href="/harga"
            className="btn btn-ghost hidden sm:inline-flex"
          >
            Harga
          </Link>
          <Link href="/masuk" className="btn btn-outline">
            Masuk
          </Link>
          <Link href="/daftar" className="btn">
            Daftar
          </Link>
        </nav>
      </div>
    </header>
  );
}