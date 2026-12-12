"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { pesanError, toApiError } from "@/lib/helpers";
import { useMe } from "@/lib/useMe";
import type { Features, Plan, SettingsResponse } from "@/lib/types";
import Pilihan from "@/components/Pilihan";
import TidakDitemukan from "@/components/TidakDitemukan";
import { useConfirm } from "@/components/useConfirm";
import { salinTeks } from "@/lib/clipboard";
import { KotakError, Memuat, Pesan } from "@/components/Status";

const FITUR_LABEL: Record<keyof Features, string> = {
  radar: "Workload Radar",
  badges: "Badge",
  panic: "Mode Panik",
  guest: "Link tamu",
  recap: "Rekap acara",
};

// nilai plan mengikuti openapi.yaml: free, pro, kampus
const PLAN_OPTIONS: { value: Plan; label: string }[] = [
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
  { value: "kampus", label: "Kampus" },
];

// nama paket untuk tampilan; kalau belum terdaftar, tampilkan apa adanya
function labelPlan(name: string): string {
  return PLAN_OPTIONS.find((o) => o.value === name)?.label ?? name;
}

// baris pemakaian dengan meter, merah anggur kalau kuota penuh
function Pemakaian({
  label,
  used,
  limit,
}: {
  label: string;
  used: number;
  limit: number | null;
}) {
  const penuh = limit !== null && used >= limit;
  const persen = limit === null || limit === 0 ? 0 : Math.min(100, (used / limit) * 100);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-semibold">{label}</span>
        <span className="flex items-center gap-2">
          {penuh && <span className="chip chip-hot">Penuh</span>}
          <span className="font-semibold">
            {limit === null ? `${used}, tanpa batas` : `${used} dari ${limit}`}
          </span>
        </span>
      </div>
      {limit !== null && (
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-[var(--line)]"
          role="progressbar"
          aria-valuenow={used}
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-label={`Pemakaian ${label.toLowerCase()}`}
        >
          <div
            className={`h-full rounded-full ${
              penuh ? "bg-[var(--wine)]" : "bg-[var(--sky)]"
            }`}
            style={{ width: `${persen}%` }}
          />
        </div>
      )}
    </div>
  );
}

export default function SettingsPage() {
  const { slug } = useParams<{ slug: string }>();
  const { role } = useMe(slug);
  const isOwner = role === "owner";
  const { confirm, confirmDialog } = useConfirm();

  const [data, setData] = useState<SettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const [nama, setNama] = useState("");
  const [planBaru, setPlanBaru] = useState<Plan>("free");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [actionError, setActionError] = useState("");
  const [tersalin, setTersalin] = useState(false);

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
      return "Nama organisasi sudah diganti.";
    });
  }

  async function putarKode() {
    const ya = await confirm(
      "Kode yang sekarang langsung tidak berlaku. Anggota yang sudah gabung aman, tapi yang belum sempat gabung perlu dikirimi kode baru.",
      {
        title: "Ganti kode undangan?",
        confirmLabel: "Ganti kode",
      }
    );
    if (!ya) return;
    aksi("kode", async () => {
      await api(`/o/${slug}/settings`, {
        method: "PATCH",
        body: { rotateInviteCode: true },
      });
      await load();
      return "Kode undangan sudah diganti. Jangan lupa bagikan yang baru, ya.";
    });
  }

  async function gantiPlan() {
    if (!data) return;
    const urutan: Plan[] = ["free", "pro", "kampus"];
    const turun = urutan.indexOf(planBaru) < urutan.indexOf(data.plan.name);
    if (turun) {
      const ya = await confirm(
        `Beberapa fitur bakal tidak bisa dipakai lagi setelah turun ke ${labelPlan(planBaru)}. Kalau jumlah board aktif atau anggota melebihi kuota paket baru, perubahan ini akan ditolak.`,
        { title: `Turun ke paket ${labelPlan(planBaru)}?`, confirmLabel: "Ya, ganti paket" }
      );
      if (!ya) return;
    }
    aksi("plan", async () => {
      const res = await api<SettingsResponse>(`/o/${slug}/plan`, {
        method: "PUT",
        body: { plan: planBaru },
      });
      setData(res);
      setNama(res.org.name);
      setPlanBaru(res.plan.name);
      return `Beres, sekarang organisasimu pakai paket ${labelPlan(res.plan.name)}.`;
    });
  }

  async function salinKode(kode: string) {
    setMsg("");
    setActionError("");
    if (await salinTeks(kode)) {
      setTersalin(true);
      setTimeout(() => setTersalin(false), 1600);
    } else {
      setActionError("Gagal menyalin otomatis. Salin kodenya manual saja, ya.");
    }
  }

  if (loading) return <Memuat />;
  if (error?.status === 404) return <TidakDitemukan />;
  if (error)
    return (
      <KotakError
        pesan={error.message}
        onRetry={() => {
          setLoading(true);
          load();
        }}
      />
    );
  if (!data) return null;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold">Pengaturan</h1>

      {msg && (
        <Pesan jenis="ok" onTutup={() => setMsg("")}>
          {msg}
        </Pesan>
      )}
      {actionError && (
        <Pesan jenis="error" onTutup={() => setActionError("")}>
          {actionError}
        </Pesan>
      )}

      {!isOwner && (
        <p className="text-sm text-[var(--mute)]">
          Nama organisasi, kode undangan, dan paket hanya bisa diubah oleh
          Ketua. Kamu tetap bisa melihat semuanya di sini.
        </p>
      )}

      {/* info organisasi */}
      <section className="card space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
            Organisasi
          </h2>
          <span className="chip">{labelPlan(data.plan.name)}</span>
        </div>
        <p className="text-sm text-[var(--mute)]">
          Alamat: <span className="font-mono">/o/{data.org.slug}</span>{" "}
          (tidak bisa diganti)
        </p>
        {isOwner ? (
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (nama.trim() && nama.trim() !== data.org.name) simpanNama();
            }}
          >
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              aria-label="Nama organisasi"
              className="h-10 min-w-[240px] text-sm"
            />
            <button
              type="submit"
              disabled={
                busy === "nama" || !nama.trim() || nama.trim() === data.org.name
              }
              className="btn disabled:opacity-50"
            >
              {busy === "nama" ? "Menyimpan..." : "Simpan nama"}
            </button>
          </form>
        ) : (
          <p className="font-semibold">{data.org.name}</p>
        )}
        <p className="text-xs text-[var(--mute)]">
          Mau atur role anggota? Buka{" "}
          <Link href={`/o/${slug}/members`} className="font-semibold">
            Anggota
          </Link>
          . Tanggal acara diatur di masing-masing{" "}
          <Link href={`/o/${slug}/boards`} className="font-semibold">
            Board
          </Link>
          .
        </p>
      </section>

      {/* kode undangan (hanya Ketua dan BPH) */}
      {data.org.inviteCode && (
        <section className="card space-y-3">
          <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
            Kode undangan
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-[var(--soft)] px-4 py-2 font-mono text-base font-semibold">
              {data.org.inviteCode}
            </span>
            <button
              onClick={() => salinKode(data.org.inviteCode!)}
              className="btn btn-outline btn-sm"
            >
              {tersalin ? "Tersalin ✓" : "Salin kode"}
            </button>
            {isOwner && (
              <button
                onClick={putarKode}
                disabled={busy === "kode"}
                className="btn btn-ghost btn-sm disabled:opacity-50"
              >
                Ganti kode
              </button>
            )}
          </div>
          <p className="text-xs text-[var(--mute)]">
            Kirim kode ini ke grup panitia. Anggota baru tinggal daftar, lalu
            masukkan kodenya di halaman daftar organisasi.
          </p>
        </section>
      )}

      {/* pemakaian kuota */}
      <section className="card space-y-4">
        <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
          Kuota terpakai
        </h2>
        <div className="space-y-4">
          <Pemakaian
            label="Board aktif"
            used={data.usage.boards.used}
            limit={data.usage.boards.limit}
          />
          <Pemakaian
            label="Anggota"
            used={data.usage.members.used}
            limit={data.usage.members.limit}
          />
        </div>
        <p className="text-sm text-[var(--mute)]">
          Log aktivitas disimpan selama{" "}
          <span className="font-semibold text-[var(--ink)]">
            {data.plan.logDays} hari
          </span>
          .
        </p>
      </section>

      {/* paket dan fitur */}
      <section className="card space-y-4">
        <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
          Paket {labelPlan(data.plan.name)}
        </h2>

        <ul className="grid gap-2 text-sm md:grid-cols-2">
          {(Object.keys(FITUR_LABEL) as (keyof Features)[]).map((k) => (
            <li key={k} className="flex items-center gap-2">
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${
                  data.plan.features[k]
                    ? "bg-[var(--aloe)] text-[var(--ok-text)]"
                    : "bg-[var(--line)] text-[var(--mute)]"
                }`}
                aria-hidden="true"
              >
                {data.plan.features[k] ? "✓" : "–"}
              </span>
              <span
                className={data.plan.features[k] ? "" : "text-[var(--mute)]"}
              >
                {FITUR_LABEL[k]}
                <span className="sr-only">
                  {data.plan.features[k] ? " (termasuk)" : " (tidak termasuk)"}
                </span>
              </span>
            </li>
          ))}
        </ul>

        {isOwner && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--line)] pt-4">
            <label htmlFor="ganti-paket" className="text-sm font-medium">
              Ganti paket (simulasi, tidak ada pembayaran):
            </label>
            <Pilihan
              id="ganti-paket"
              value={planBaru}
              onChange={(v) => setPlanBaru(v as Plan)}
              className="w-36"
              options={PLAN_OPTIONS.map((o) => ({
                value: o.value,
                label: o.label,
                keterangan: o.value === data.plan.name ? "sekarang" : undefined,
              }))}
            />
            <button
              onClick={gantiPlan}
              disabled={busy === "plan" || planBaru === data.plan.name}
              className="btn disabled:opacity-50"
            >
              {busy === "plan" ? "Lagi diganti..." : "Ganti paket"}
            </button>
          </div>
        )}
      </section>

      {confirmDialog}
    </div>
  );
}