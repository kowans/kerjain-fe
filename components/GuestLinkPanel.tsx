"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { pesanError, toApiError } from "@/lib/helpers";
import type { GuestLink } from "@/lib/types";
import { useConfirm } from "@/components/useConfirm";
import { salinTeks } from "@/lib/clipboard";
import { Pesan } from "@/components/Status";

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
        "Begitu link baru dibuat, link yang lama langsung mati. Jangan lupa kirim ulang link barunya ke pembina.",
        { title: "Ganti link tamu?", confirmLabel: "Ganti link" }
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
      !(await confirm("Setelah dicabut, siapa pun yang pegang link ini tidak bisa membuka papan lagi.", {
        title: "Cabut link tamu?",
        confirmLabel: "Cabut link",
        danger: true,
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
      setError("Gagal menyalin otomatis. Blok link di atas lalu salin manual, ya.");
    }
  }

  if (hidden) return null;
  if (loading)
    return (
      <section className="card p-4 text-sm text-[var(--mute)]" role="status">
        Mengambil link tamu...
      </section>
    );

  return (
    <section className="card space-y-3 p-4">
      <div className="space-y-1">
        <h2 className="font-[family-name:var(--font-body)] text-lg font-bold">
          Link tamu untuk pembina
        </h2>
        <p className="text-sm text-[var(--mute)]">
          Bagikan ke dosen pembina supaya bisa memantau papan ini tanpa
          perlu daftar akun. Mereka cuma bisa melihat, tidak bisa mengubah
          apa pun.
        </p>
      </div>

      {error && <Pesan jenis="error">{error}</Pesan>}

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
              {tersalin ? "Tersalin ✓" : "Salin link"}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => buatBaru(true)}
              disabled={busy}
              className="btn btn-ghost btn-sm disabled:opacity-50"
            >
              Ganti link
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
          {busy ? "Lagi dibuat..." : "Buat link tamu"}
        </button>
      )}

      {confirmDialog}
    </section>
  );
}