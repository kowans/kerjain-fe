"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, getToken, setToken } from "@/lib/api";
import { pesanError } from "@/lib/helpers";
import type { AuthResponse } from "@/lib/types";
import Logo from "@/components/Logo";
import { Pesan } from "@/components/Status";

export default function MasukPage() {
  const router = useRouter();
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
      const res = await api<AuthResponse>("/auth/login", {
        method: "POST",
        body: { email, password },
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
            <h1 className="text-3xl font-extrabold">Masuk</h1>
            <p className="text-sm text-[var(--mute)]">
              Senang lihat kamu lagi. Masuk untuk lanjut ke papan tugasmu.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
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
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pr-20"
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
            </div>

            {error && <Pesan jenis="error">{error}</Pesan>}

            <button
              type="submit"
              disabled={loading}
              className="btn h-11 w-full disabled:opacity-50"
            >
              {loading ? "Sebentar..." : "Masuk"}
            </button>
          </form>

          <p className="text-sm text-[var(--mute)]">
            Belum punya akun?{" "}
            <Link href="/daftar" className="font-semibold">
              Daftar dulu, gratis
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}