"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { pesanError, toApiError } from "@/lib/helpers";
import { useMe } from "@/lib/useMe";
import type { Features, Plan, SettingsResponse } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";

const FITUR_LABEL: Record<keyof Features, string> = {
  radar: "Workload Radar",
  badges: "Badge",
  panic: "Mode Panik",
  guest: "Akses tamu",
  recap: "Rekap acara",
};

const PLAN_OPTIONS: { value: Plan; label: string }[] = [
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
];

function pemakaian(used: number, limit: number | null) {
  return limit === null ? `${used} (tanpa batas)` : `${used} dari ${limit}`;
}

export default function SettingsPage() {
  const { slug } = useParams<{ slug: string }>();
  const { role } = useMe(slug);
  const isOwner = role === "owner";

  const [data, setData] = useState<SettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const [nama, setNama] = useState("");
  const [planBaru, setPlanBaru] = useState<Plan>("free");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await api<SettingsResponse>(`/o/${slug}/settings`);
      setData(res);
      setNama(res.org.name);
      setPlanBaru(res.plan.name);
      setError(null);
    } catch (err) {
      setData(null);
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  async function aksi(kunci: string, fn: () => Promise<string>) {
    setMsg("");
    setActionError("");
    setBusy(kunci);
    try {
      setMsg(await fn());
    } catch (err) {
      // termasuk QUOTA_BOARDS / QUOTA_MEMBERS saat downgrade ditolak
      setActionError(pesanError(err));
    } finally {
      setBusy(null);
    }
  }

  function simpanNama() {
    aksi("nama", async () => {
      await api(`/o/${slug}/settings`, {
        method: "PATCH",
        body: { name: nama.trim() },
      });
      await load();
      return "Nama organisasi disimpan.";
    });
  }

  function putarKode() {
    if (
      !window.confirm(
        "Buat kode undangan baru? Kode lama tidak bisa dipakai lagi."
      )
    )
      return;
    aksi("kode", async () => {
      await api(`/o/${slug}/settings`, {
        method: "PATCH",
        body: { rotateInviteCode: true },
      });
      await load();
      return "Kode undangan baru dibuat.";
    });
  }

  function gantiPlan() {
    aksi("plan", async () => {
      const res = await api<SettingsResponse>(`/o/${slug}/plan`, {
        method: "PUT",
        body: { plan: planBaru },
      });
      setData(res);
      setNama(res.org.name);
      setPlanBaru(res.plan.name);
      return `Paket sekarang: ${res.plan.name}.`;
    });
  }

  async function salinKode(kode: string) {
    try {
      await navigator.clipboard.writeText(kode);
      setMsg("Kode undangan disalin.");
    } catch {
      setMsg("Gagal menyalin, salin manual saja.");
    }
  }

  if (loading) return <p>Memuat...</p>;
  if (error?.status === 404) return <TidakDitemukan />;
  if (error) return <p className="text-red-600">{error.message}</p>;
  if (!data) return null;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Pengaturan</h1>

      {msg && (
        <p className="rounded border border-green-300 bg-green-50 p-2 text-sm">
          {msg}
        </p>
      )}
      {actionError && (
        <p className="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">
          {actionError}
        </p>
      )}

      {/* info organisasi */}
      <section className="space-y-2 rounded-xl border p-4">
        <h2 className="font-semibold">Organisasi</h2>
        <p className="text-sm text-gray-600">
          Alamat: <span className="font-mono">/o/{data.org.slug}</span> · Paket{" "}
          {data.plan.name}
        </p>
        {isOwner ? (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="rounded border p-2 text-sm"
            />
            <button
              onClick={simpanNama}
              disabled={busy === "nama" || !nama.trim()}
              className="rounded bg-black px-3 py-2 text-sm text-white disabled:opacity-50"
            >
              {busy === "nama" ? "Menyimpan..." : "Simpan nama"}
            </button>
          </div>
        ) : (
          <p className="font-medium">{data.org.name}</p>
        )}
      </section>

      {/* kode undangan (hanya Ketua dan BPH) */}
      {data.org.inviteCode && (
        <section className="space-y-2 rounded-xl border p-4">
          <h2 className="font-semibold">Kode undangan</h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-gray-100 px-3 py-1 font-mono">
              {data.org.inviteCode}
            </span>
            <button
              onClick={() => salinKode(data.org.inviteCode!)}
              className="text-sm underline"
            >
              Salin
            </button>
            {isOwner && (
              <button
                onClick={putarKode}
                disabled={busy === "kode"}
                className="text-sm underline disabled:opacity-50"
              >
                Buat kode baru
              </button>
            )}
          </div>
          <p className="text-xs text-gray-600">
            Bagikan kode ini ke anggota baru. Mereka masuk lewat menu
            &quot;Gabung lewat kode undangan&quot;.
          </p>
        </section>
      )}

      {/* pemakaian dan paket */}
      <section className="space-y-3 rounded-xl border p-4">
        <h2 className="font-semibold">Pemakaian &amp; paket</h2>
        <ul className="text-sm">
          <li>
            Board aktif:{" "}
            {pemakaian(data.usage.boards.used, data.usage.boards.limit)}
          </li>
          <li>
            Anggota:{" "}
            {pemakaian(data.usage.members.used, data.usage.members.limit)}
          </li>
          <li>Log disimpan: {data.plan.logDays} hari</li>
        </ul>

        <ul className="grid gap-1 text-sm md:grid-cols-2">
          {(Object.keys(FITUR_LABEL) as (keyof Features)[]).map((k) => (
            <li key={k}>
              {data.plan.features[k] ? "✓" : "✗"} {FITUR_LABEL[k]}
            </li>
          ))}
        </ul>

        {isOwner && (
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <label className="text-sm">Ganti paket (simulasi, tanpa bayar):</label>
            <select
              value={planBaru}
              onChange={(e) => setPlanBaru(e.target.value as Plan)}
              className="rounded border p-1 text-sm"
            >
              {PLAN_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <button
              onClick={gantiPlan}
              disabled={busy === "plan" || planBaru === data.plan.name}
              className="rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
            >
              {busy === "plan" ? "Memproses..." : "Terapkan"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}