"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, ApiError, setToken } from "@/lib/api";
import type { AuthResponse } from "@/lib/types";
import Logo from "@/components/Logo";

export default function DaftarPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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
      if (err instanceof ApiError) {
        // VALIDATION_FAILED membawa pesan per field di details.fields
        const fields = err.details?.fields as Record<string, string> | undefined;
        const detail = fields ? Object.values(fields).join(" ") : "";
        setError(detail || err.message);
      } else {
        setError("Terjadi kesalahan.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      {/* panel merek, hanya di layar lebar */}
      <aside className="hidden flex-col justify-between bg-[var(--wine)] p-12 text-white lg:flex">
        <Logo inverted className="text-5xl" />
        <div className="space-y-4">
          <h2 className="max-w-md text-3xl font-extrabold leading-tight text-white">
            Task board untuk organisasi dan kepanitiaan.
          </h2>
          <p className="max-w-md text-[var(--aloe)]">
            Bagi tugas, pantau progres, dan jaga acara tetap sesuai jadwal.
          </p>
        </div>
      </aside>

      {/* form */}
      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-8">
          <div className="lg:hidden">
            <Logo className="text-4xl" />
          </div>

          <div className="space-y-1">
            <h1 className="text-3xl font-extrabold">Daftar</h1>
            <p className="text-sm text-[var(--mute)]">
              Buat akun, lalu buat atau gabung ke organisasi.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="nama" className="text-sm font-medium">
                Nama lengkap
              </label>
              <input
                id="nama"
                type="text"
                autoComplete="name"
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
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full"
                minLength={8}
                required
              />
              <p className="text-xs text-[var(--mute)]">Minimal 8 karakter.</p>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-[#e7b4b8] bg-[#fbe9ea] px-4 py-2 text-sm font-medium text-[#a3262f]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn h-11 w-full disabled:opacity-50"
            >
              {loading ? "Memproses..." : "Daftar"}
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