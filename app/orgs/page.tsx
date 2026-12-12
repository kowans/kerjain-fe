"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, clearToken, getToken } from "@/lib/api";
import { pesanError, ROLE_LABEL } from "@/lib/helpers";
import { KotakError, Memuat, Pesan } from "@/components/Status";
import type { MeResponse } from "@/lib/types";
import Logo from "@/components/Logo";


export default function OrgsPage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [code, setCode] = useState("");
  const [joinError, setJoinError] = useState("");
  const [joining, setJoining] = useState(false);

  async function loadMe() {
    setLoading(true);
    setError("");
    try {
      const data = await api<MeResponse>("/auth/me");
      setMe(data);
    } catch (err) {
      setError(pesanError(err));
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
        body: { code: code.trim().toUpperCase() },
      });
      router.push(`/o/${res.org.slug}`);
    } catch (err) {
      setJoinError(pesanError(err));
    } finally {
      setJoining(false);
    }
  }

  function handleLogout() {
    clearToken();
    router.push("/masuk");
  }


  return (
    <main className="min-h-screen">
      <header className="flex h-20 items-center justify-between border-b border-[var(--line)] bg-white px-6 md:px-10">
        <Link href="/orgs" className="no-underline" aria-label="Kerjain">
          <Logo className="text-4xl" />
        </Link>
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
        {loading && <Memuat />}
        {error && <KotakError pesan={error} onRetry={loadMe} />}

        {me && (
          <>
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold">
            Halo, {me.user.displayName.split(" ")[0]}!
          </h1>
          <p className="text-sm text-[var(--mute)]">
            {me.memberships.length > 0
              ? "Mau buka organisasi yang mana hari ini?"
              : "Kamu belum gabung ke organisasi mana pun. Yuk mulai dari salah satu cara di bawah."}
          </p>
        </div>

        <section className="space-y-3" aria-label="Organisasi kamu">
          {me?.memberships.map((m) => (
            <Link
              key={m.org.id}
              href={`/o/${m.org.slug}`}
              className="card flex items-center justify-between gap-3 text-[var(--ink)] no-underline hover:bg-[var(--soft)]"
            >
              <span className="min-w-0 truncate font-semibold">{m.org.name}</span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="chip">{ROLE_LABEL[m.role]}</span>
                <span className="chip capitalize">{m.org.plan}</span>
              </span>
            </Link>
          ))}
        </section>

        <Link href="/orgs/baru" className="btn h-11 w-full no-underline">
          + Bikin organisasi baru
        </Link>

        <form onSubmit={handleJoin} className="card space-y-3">
          <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
            Punya kode undangan?
          </h2>
          <p className="text-sm text-[var(--mute)]">
            Minta kodenya ke Ketua atau BPH organisasimu, lalu masukkan di sini.
          </p>
          <input
            type="text"
            placeholder="Contoh: FESBUD-7Q2K"
            aria-label="Kode undangan"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full"
            required
          />
          {joinError && <Pesan jenis="error">{joinError}</Pesan>}
          <button
            type="submit"
            disabled={joining}
            className="btn btn-outline w-full disabled:opacity-50"
          >
            {joining ? "Mengecek kode..." : "Gabung"}
          </button>
        </form>
          </>
        )}
      </div>
    </main>
  );
}