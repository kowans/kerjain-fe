"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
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
        body: { name, slug },
      });
      router.push(`/o/${res.org.slug}`);
    } catch (err) {
      if (err instanceof ApiError) {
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
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md space-y-8">
        <Logo className="text-4xl" />

        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold">Buat organisasi</h1>
          <p className="text-sm text-[var(--mute)]">
            Kamu otomatis menjadi Ketua dan organisasi mulai di paket Free.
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
              Alamat (slug)
            </label>
            <input
              id="slug-org"
              type="text"
              placeholder="fesbud-2026"
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugEdited(true);
              }}
              className="w-full"
              pattern="[a-z0-9\-]{3,40}"
              title="3 sampai 40 huruf kecil, angka, atau tanda hubung"
              required
            />
            <p className="text-xs text-[var(--mute)]">
              Huruf kecil, angka, atau tanda hubung (3 sampai 40 karakter).
            </p>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-[#e7b4b8] bg-[#fbe9ea] px-4 py-2 text-sm font-medium text-[#a3262f]"
            >
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <Link href="/orgs" className="btn btn-outline no-underline">
              Kembali
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="btn flex-1 disabled:opacity-50"
            >
              {loading ? "Memproses..." : "Buat organisasi"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}