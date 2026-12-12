"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, ApiError, clearToken, getToken } from "@/lib/api";
import type { MeResponse } from "@/lib/types";

const ROLE_LABEL: Record<string, string> = {
  owner: "Ketua",
  admin: "BPH",
  member: "Staf",
  viewer: "Pembina",
};

export default function OrgsPage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [code, setCode] = useState("");
  const [joinError, setJoinError] = useState("");
  const [joining, setJoining] = useState(false);

  async function loadMe() {
    try {
      const data = await api<MeResponse>("/auth/me");
      setMe(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // belum login: kembalikan ke halaman masuk
    if (!getToken()) {
      router.replace("/masuk");
      return;
    }
    loadMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setJoinError("");
    setJoining(true);
    try {
      const res = await api<{ org: { slug: string } }>("/orgs/join", {
        method: "POST",
        body: { code: code.trim() },
      });
      router.push(`/o/${res.org.slug}`);
    } catch (err) {
      setJoinError(err instanceof ApiError ? err.message : "Terjadi kesalahan.");
    } finally {
      setJoining(false);
    }
  }

  function handleLogout() {
    clearToken();
    router.push("/masuk");
  }

  if (loading) return <main className="p-6">Memuat...</main>;
  if (error) return <main className="p-6 text-red-600">{error}</main>;

  return (
    <main className="mx-auto max-w-xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Pilih organisasi</h1>
          <p className="text-sm text-gray-600">
            Halo, {me?.user.displayName}
          </p>
        </div>
        <button onClick={handleLogout} className="text-sm underline">
          Keluar
        </button>
      </div>

      <section className="space-y-2">
        {me?.memberships.length === 0 && (
          <p className="text-sm text-gray-600">
            Kamu belum tergabung di organisasi mana pun. Buat baru atau gabung
            lewat kode undangan.
          </p>
        )}
        {me?.memberships.map((m) => (
          <Link
            key={m.org.id}
            href={`/o/${m.org.slug}`}
            className="flex items-center justify-between rounded-lg border p-4 hover:bg-gray-50"
          >
            <span className="font-medium">{m.org.name}</span>
            <span className="text-xs text-gray-600">
              {ROLE_LABEL[m.role]} · {m.org.plan}
            </span>
          </Link>
        ))}
      </section>

      <Link
        href="/orgs/baru"
        className="block rounded bg-black p-2 text-center text-white"
      >
        Buat organisasi baru
      </Link>

      <form onSubmit={handleJoin} className="space-y-2 rounded-lg border p-4">
        <h2 className="font-semibold">Gabung lewat kode undangan</h2>
        <input
          type="text"
          placeholder="Contoh: FESBUD-7Q2K"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="w-full rounded border p-2"
          required
        />
        {joinError && <p className="text-sm text-red-600">{joinError}</p>}
        <button
          type="submit"
          disabled={joining}
          className="w-full rounded border p-2 disabled:opacity-50"
        >
          {joining ? "Memproses..." : "Gabung"}
        </button>
      </form>
    </main>
  );
}