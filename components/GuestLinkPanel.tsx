"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { pesanError, toApiError } from "@/lib/helpers";
import type { GuestLink } from "@/lib/types";
import { useConfirm } from "@/components/useConfirm";
import { salinTeks } from "@/lib/clipboard";

// panel kelola link tamu untuk satu board (Ketua dan BPH, paket Kampus)
export default function GuestLinkPanel({
  slug,
  boardId,
}: {
  slug: string;
  boardId: string;
}) {
  const { confirm, confirmDialog } = useConfirm();
  const path = `/o/${slug}/boards/${boardId}/guest-link`;

  const [link, setLink] = useState<GuestLink | null>(null);
  const [hidden, setHidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tersalin, setTersalin] = useState(false);

  const load = useCallback(async () => {
    try {
      setLink(await api<GuestLink>(path));
    } catch (err) {
      const e = toApiError(err);
      // paket atau role tidak berhak: sembunyikan panel, bukan error
      if (e.code === "FEATURE_NOT_IN_PLAN" || e.code === "FORBIDDEN_ROLE") {
        setHidden(true);
      } else {
        setError(e.message);
      }
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);

  async function buatBaru(ganti: boolean) {
    if (
      ganti &&
      !(await confirm(
        "Link lama tidak bisa dipakai lagi setelah link baru dibuat.",
        { title: "Buat link baru?", confirmLabel: "Buat" }
      ))
    ) {
      return;
    }
    setError("");
    setBusy(true);
    try {
      setLink(await api<GuestLink>(path, { method: "POST" }));
    } catch (err) {
      setError(pesanError(err));
    } finally {
      setBusy(false);
    }
  }

  async function cabut() {
    if (
      !(await confirm("Pembina tidak bisa lagi membuka papan lewat link ini.", {
        title: "Cabut link tamu?",
        confirmLabel: "Cabut",
      }))
    ) {
      return;
    }
    setError("");
    setBusy(true);
    try {
      await api<void>(path, { method: "DELETE" });
      setLink({ enabled: false, token: null, createdAt: null });
    } catch (err) {
      setError(pesanError(err));
    } finally {
      setBusy(false);
    }
  }

  const url =
    link?.enabled && link.token && typeof window !== "undefined"
      ? `${window.location.origin}/tamu/${link.token}`
      : "";

  async function salin() {
    if (await salinTeks(url)) {
      setTersalin(true);
      setTimeout(() => setTersalin(false), 1600);
    } else {
      setError("Gagal menyalin, salin manual saja.");
    }
  }

  if (hidden || loading) return null;

  return (
    <section className="card space-y-3 p-4">
      <div className="space-y-1">
        <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
          Link tamu untuk pembina
        </h2>
        <p className="text-sm text-[var(--mute)]">
          Pembina bisa melihat papan ini tanpa login. Tampilannya hanya baca.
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

      {link?.enabled && url ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              readOnly
              value={url}
              aria-label="Link tamu"
              onFocus={(e) => e.currentTarget.select()}
              className="h-10 min-w-[240px] flex-1 font-mono text-xs"
            />
            <button onClick={salin} className="btn btn-outline btn-sm">
              {tersalin ? "Tersalin" : "Salin"}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => buatBaru(true)}
              disabled={busy}
              className="btn btn-ghost btn-sm disabled:opacity-50"
            >
              Buat link baru
            </button>
            <button
              onClick={cabut}
              disabled={busy}
              className="btn btn-danger btn-sm disabled:opacity-50"
            >
              Cabut link
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => buatBaru(false)}
          disabled={busy}
          className="btn disabled:opacity-50"
        >
          {busy ? "Membuat..." : "Buat link tamu"}
        </button>
      )}

      {confirmDialog}
    </section>
  );
}