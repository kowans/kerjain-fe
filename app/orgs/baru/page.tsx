"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { pesanError } from "@/lib/helpers";
import { Pesan } from "@/components/Status";
import Logo from "@/components/Logo";

// "Panitia Festival Budaya 2026" -> "panitia-festival-budaya-2026"
function toSlug(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export default function OrgBaruPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleNameChange(value: string) {
    setName(value);
    // slug ikut terisi otomatis selama belum diubah manual
    if (!slugEdited) setSlug(toSlug(value));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api<{ org: { slug: string } }>("/orgs", {
        method: "POST",
        body: { name: name.trim(), slug },
      });
      router.push(`/o/${res.org.slug}`);
    } catch (err) {
      setError(pesanError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md space-y-8">
        <Link href="/orgs" className="inline-block no-underline" aria-label="Kerjain, ke daftar organisasi">
          <Logo className="text-4xl" />
        </Link>

        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold">Buat organisasi</h1>
          <p className="text-sm text-[var(--mute)]">
            Kamu otomatis jadi Ketua. Organisasi baru mulai di paket Free,
            dan bisa di-upgrade kapan saja.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="nama-org" className="text-sm font-medium">
              Nama organisasi
            </label>
            <input
              id="nama-org"
              type="text"
              placeholder="Panitia Festival Budaya 2026"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              className="w-full"
              required
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="slug-org" className="text-sm font-medium">
              Alamat link
            </label>
            <input
              id="slug-org"
              type="text"
              placeholder="fesbud-2026"
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"));
                setSlugEdited(true);
              }}
              aria-describedby="slug-bantuan"
              autoCapitalize="none"
              spellCheck={false}
              className="w-full"
              pattern="[a-z0-9\-]{3,40}"
              title="Pakai huruf kecil, angka, atau tanda hubung (3 sampai 40 karakter)"
              required
            />
            <p id="slug-bantuan" className="text-xs text-[var(--mute)]">
              Jadi alamat organisasimu:{" "}
              <span className="font-mono text-[var(--ink)]">
                /o/{slug || "nama-organisasi"}
              </span>
              . Pakai huruf kecil, angka, atau tanda hubung (3 sampai 40
              karakter).
            </p>
          </div>

          {error && <Pesan jenis="error">{error}</Pesan>}

          <div className="flex gap-2">
            <Link href="/orgs" className="btn btn-outline no-underline">
              Kembali
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="btn flex-1 disabled:opacity-50"
            >
              {loading ? "Lagi dibuat..." : "Buat organisasi"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}