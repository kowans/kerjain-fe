"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";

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
    <main className="min-h-screen flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-xl border p-6"
      >
        <h1 className="text-2xl font-bold">Buat organisasi</h1>

        <div className="space-y-1">
          <label className="text-sm">Nama organisasi</label>
          <input
            type="text"
            placeholder="Panitia Festival Budaya 2026"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            className="w-full rounded border p-2"
            required
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm">Alamat (slug)</label>
          <input
            type="text"
            placeholder="fesbud-2026"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              setSlugEdited(true);
            }}
            className="w-full rounded border p-2"
            pattern="[a-z0-9-]{3,40}"
            title="3 sampai 40 huruf kecil, angka, atau tanda hubung"
            required
          />
          <p className="text-xs text-gray-600">
            Huruf kecil, angka, atau tanda hubung (3 sampai 40 karakter).
          </p>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-black p-2 text-white disabled:opacity-50"
        >
          {loading ? "Memproses..." : "Buat organisasi"}
        </button>

        <Link href="/orgs" className="block text-center text-sm underline">
          Kembali
        </Link>
      </form>
    </main>
  );
}