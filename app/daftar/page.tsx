"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, ApiError, setToken } from "@/lib/api";
import type { AuthResponse } from "@/lib/types";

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
    <main className="min-h-screen flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-xl border p-6"
      >
        <h1 className="text-2xl font-bold">Daftar di Kerjain</h1>

        <input
          type="text"
          placeholder="Nama lengkap"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="w-full rounded border p-2"
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded border p-2"
          required
        />
        <input
          type="password"
          placeholder="Password (minimal 8 karakter)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded border p-2"
          minLength={8}
          required
        />

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-black p-2 text-white disabled:opacity-50"
        >
          {loading ? "Memproses..." : "Daftar"}
        </button>

        <p className="text-sm">
          Sudah punya akun?{" "}
          <Link href="/masuk" className="underline">
            Masuk
          </Link>
        </p>
      </form>
    </main>
  );
}