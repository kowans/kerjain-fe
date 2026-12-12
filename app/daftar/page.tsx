"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, getToken, setToken } from "@/lib/api";
import { pesanError } from "@/lib/helpers";
import type { AuthResponse } from "@/lib/types";
import Logo from "@/components/Logo";
import { Pesan } from "@/components/Status";

export default function DaftarPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [lihatPassword, setLihatPassword] = useState(false);

  // sudah login: langsung ke daftar organisasi
  useEffect(() => {
    if (getToken()) router.replace("/orgs");
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api<AuthResponse>("/auth/register", {
        method: "POST",
        body: { email, password, displayName },
      });
      setToken(res.token);
      router.push("/orgs");
    } catch (err) {
      setError(pesanError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      {/* panel merek, hanya di layar lebar */}
      <aside className="hidden flex-col justify-between bg-[var(--wine)] p-12 text-white lg:flex">
        <Link href="/" className="w-fit no-underline" aria-label="Kerjain, ke beranda">
          <Logo inverted className="text-5xl" />
        </Link>
        <div className="space-y-4">
          <h2 className="max-w-md text-3xl font-extrabold leading-tight text-white">
            Kerjaan panitia rapi, deadline nggak bikin panik.
          </h2>
          <p className="max-w-md text-[var(--aloe)]">
            Bagi tugas, pantau progres, dan kawal acaramu sampai hari H.
          </p>
        </div>
      </aside>

      {/* form */}
      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-8">
          <Link href="/" className="inline-block no-underline lg:hidden" aria-label="Kerjain, ke beranda">
            <Logo className="text-4xl" />
          </Link>

          <div className="space-y-1">
            <h1 className="text-3xl font-extrabold">Buat akun</h1>
            <p className="text-sm text-[var(--mute)]">
              Cukup satu akun untuk semua organisasi dan kepanitiaanmu.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="nama" className="text-sm font-medium">
                Nama
              </label>
              <input
                id="nama"
                type="text"
                autoComplete="name"
                placeholder="Nama yang biasa dipanggil teman"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full"
                required
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="email" className="text-sm font-medium">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full"
                required
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="password" className="text-sm font-medium">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={lihatPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pr-20"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  onClick={() => setLihatPassword((v) => !v)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-semibold text-[var(--mute)] hover:bg-[var(--soft)]"
                  aria-pressed={lihatPassword}
                >
                  {lihatPassword ? "Sembunyikan" : "Lihat"}
                </button>
              </div>
              <p className="text-xs text-[var(--mute)]">
                Minimal 8 karakter. Campur huruf dan angka biar lebih aman.
              </p>
            </div>

            {error && <Pesan jenis="error">{error}</Pesan>}

            <button
              type="submit"
              disabled={loading}
              className="btn h-11 w-full disabled:opacity-50"
            >
              {loading ? "Lagi bikin akun..." : "Buat akun"}
            </button>
          </form>

          <p className="text-sm text-[var(--mute)]">
            Sudah punya akun?{" "}
            <Link href="/masuk" className="font-semibold">
              Masuk
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}