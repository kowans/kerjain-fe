"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, ApiError, clearToken, getToken } from "@/lib/api";
import type { MeResponse } from "@/lib/types";
import Logo from "@/components/Logo";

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

  if (loading)
    return <main className="p-6 text-[var(--mute)]">Memuat...</main>;
  if (error) return <main className="p-6 text-[#a3262f]">{error}</main>;

  return (
    <main className="min-h-screen">
      <header className="flex h-20 items-center justify-between border-b border-[var(--line)] bg-white px-6 md:px-10">
        <Logo className="text-4xl" />
        <div className="flex items-center gap-3">
          <span className="hidden text-sm font-medium md:inline">
            {me?.user.displayName}
          </span>
          <button onClick={handleLogout} className="btn btn-outline">
            Keluar
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-2xl space-y-8 px-6 py-10">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold">Pilih organisasi</h1>
          <p className="text-sm text-[var(--mute)]">
            Halo, {me?.user.displayName}
          </p>
        </div>

        <section className="space-y-3">
          {me?.memberships.length === 0 && (
            <p className="text-sm text-[var(--mute)]">
              Kamu belum tergabung di organisasi mana pun. Buat baru atau gabung
              lewat kode undangan.
            </p>
          )}
          {me?.memberships.map((m) => (
            <Link
              key={m.org.id}
              href={`/o/${m.org.slug}`}
              className="card flex items-center justify-between gap-3 text-[var(--ink)] no-underline hover:bg-[var(--soft)]"
            >
              <span className="font-semibold">{m.org.name}</span>
              <span className="flex items-center gap-2">
                <span className="chip">{ROLE_LABEL[m.role]}</span>
                <span className="chip capitalize">{m.org.plan}</span>
              </span>
            </Link>
          ))}
        </section>

        <Link href="/orgs/baru" className="btn h-11 w-full no-underline">
          + Buat organisasi baru
        </Link>

        <form onSubmit={handleJoin} className="card space-y-3">
          <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
            Gabung lewat kode undangan
          </h2>
          <input
            type="text"
            placeholder="Contoh: FESBUD-7Q2K"
            aria-label="Kode undangan"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full"
            required
          />
          {joinError && (
            <p
              role="alert"
              className="rounded-lg border border-[#e7b4b8] bg-[#fbe9ea] px-4 py-2 text-sm font-medium text-[#a3262f]"
            >
              {joinError}
            </p>
          )}
          <button
            type="submit"
            disabled={joining}
            className="btn btn-outline w-full disabled:opacity-50"
          >
            {joining ? "Memproses..." : "Gabung"}
          </button>
        </form>
      </div>
    </main>
  );
}