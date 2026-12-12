"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { pesanError, ROLE_LABEL, toApiError } from "@/lib/helpers";
import { useMe } from "@/lib/useMe";
import type { MemberItem, MembersResponse, Role } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";
import Avatar from "@/components/Avatar";
import { useConfirm } from "@/components/useConfirm";
import { KotakError, Memuat, Pesan } from "@/components/Status";

const ROLES: Role[] = ["owner", "admin", "member", "viewer"];

export default function MembersPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { me, role } = useMe(slug);
  const { confirm, confirmDialog } = useConfirm();

  const isOwner = role === "owner";
  const canEditDivision = role === "owner" || role === "admin";

  const [data, setData] = useState<MembersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [actionError, setActionError] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<Role>("member");
  const [editDivision, setEditDivision] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await api<MembersResponse>(`/o/${slug}/members`);
      setData(res);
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

  function mulaiEdit(m: MemberItem) {
    setActionError("");
    setEditingId(m.user.id);
    setEditRole(m.role);
    setEditDivision(m.division ?? "");
  }

  async function simpanEdit(m: MemberItem) {
    setActionError("");
    setSaving(true);
    try {
      // Ketua boleh ubah role dan divisi, BPH hanya divisi
      const body: Record<string, unknown> = {
        division: editDivision.trim() || null,
      };
      if (isOwner) body.role = editRole;

      await api(`/o/${slug}/members/${m.user.id}`, { method: "PATCH", body });
      setEditingId(null);
      setNotice(`Data ${m.user.displayName} sudah diperbarui.`);
      await load();
    } catch (err) {
      setActionError(pesanError(err));
    } finally {
      setSaving(false);
    }
  }

  async function keluarkan(m: MemberItem, self: boolean) {
    const pesan = self
      ? "Kamu tidak akan bisa membuka board organisasi ini lagi. Kalau mau balik, minta kode undangan ke Ketua atau BPH."
      : `Tugas yang dipegang ${m.user.displayName} akan jadi tanpa PJ, jadi jangan lupa dibagi ulang.`;
    const ok = await confirm(pesan, {
      title: self
        ? "Keluar dari organisasi ini?"
        : `Keluarkan ${m.user.displayName}?`,
      confirmLabel: self ? "Ya, keluar" : "Keluarkan",
      danger: true,
    });
    if (!ok) return;

    setActionError("");
    setNotice("");
    try {
      await api<void>(`/o/${slug}/members/${m.user.id}`, { method: "DELETE" });
      if (self) router.push("/orgs");
      else {
        setNotice(`${m.user.displayName} sudah dikeluarkan.`);
        await load();
      }
    } catch (err) {
      // termasuk LAST_OWNER kalau mencoba mengeluarkan Ketua terakhir
      setActionError(pesanError(err));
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
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold">Anggota</h1>
        <p className="text-sm text-[var(--mute)]">
          <span className="font-semibold text-[var(--ink)]">
            {data.usage.used}
            {data.usage.limit !== null ? ` dari ${data.usage.limit}` : ""}
          </span>{" "}
          {data.usage.limit !== null
            ? "slot anggota sudah terisi."
            : "anggota, tanpa batas."}{" "}
          Mau ajak orang baru? Bagikan kode undangan dari halaman{" "}
          <Link href={`/o/${slug}/settings`} className="font-semibold">
            Pengaturan
          </Link>
          .
        </p>
      </div>

      {notice && (
        <Pesan jenis="ok" onTutup={() => setNotice("")}>
          {notice}
        </Pesan>
      )}
      {actionError && (
        <Pesan jenis="error" onTutup={() => setActionError("")}>
          {actionError}
        </Pesan>
      )}

      <ul className="space-y-3">
        {data.items.map((m) => {
          const self = m.user.id === me?.user.id;
          const editing = editingId === m.user.id;
          const bisaKeluarkan = self || isOwner;

          return (
            <li key={m.user.id} className="card space-y-4 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  href={`/o/${slug}/members/${m.user.id}`}
                  className="flex items-center gap-3 text-[var(--ink)] no-underline"
                >
                  <Avatar
                    name={m.user.displayName}
                    color={m.user.avatarColor}
                    size="md"
                  />
                  <span className="space-y-0.5">
                    <span className="block font-semibold">
                      {m.user.displayName}
                      {self && (
                        <span className="font-normal text-[var(--mute)]">
                          {" "}
                          (kamu)
                        </span>
                      )}
                    </span>
                    {m.user.email && (
                      <span className="block text-xs text-[var(--mute)]">
                        {m.user.email}
                      </span>
                    )}
                  </span>
                </Link>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`chip ${m.role === "owner" ? "chip-hot" : ""}`}
                  >
                    {ROLE_LABEL[m.role]}
                  </span>
                  {m.division && <span className="chip">{m.division}</span>}
                  <span className="text-xs text-[var(--mute)]">
                    {m.activeTasks > 0
                      ? `Pegang ${m.activeTasks} tugas`
                      : "Lagi kosong"}
                  </span>
                </div>
              </div>

              {editing ? (
                <div className="flex flex-wrap items-end gap-3 border-t border-[var(--line)] pt-4">
                  {isOwner && (
                    <div className="space-y-1">
                      <label htmlFor={`role-${m.user.id}`} className="text-sm font-medium">
                        Role
                      </label>
                      <select
                        id={`role-${m.user.id}`}
                        value={editRole}
                        onChange={(e) => setEditRole(e.target.value as Role)}
                        className="block h-10 text-sm"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABEL[r]}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="space-y-1">
                    <label htmlFor={`divisi-${m.user.id}`} className="text-sm font-medium">
                      Divisi
                    </label>
                    <input
                      id={`divisi-${m.user.id}`}
                      autoFocus={!isOwner}
                      type="text"
                      value={editDivision}
                      onChange={(e) => setEditDivision(e.target.value)}
                      placeholder="Contoh: Publikasi"
                      className="block h-10 text-sm"
                    />
                  </div>
                  <button
                    onClick={() => simpanEdit(m)}
                    disabled={saving}
                    className="btn disabled:opacity-50"
                  >
                    {saving ? "Menyimpan..." : "Simpan"}
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="btn btn-outline"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                (canEditDivision || bisaKeluarkan) && (
                  <div className="flex items-center gap-2 border-t border-[var(--line)] pt-4">
                    {canEditDivision && (
                      <button
                        onClick={() => mulaiEdit(m)}
                        className="btn btn-outline btn-sm"
                      >
                        {isOwner ? "Ubah role/divisi" : "Ubah divisi"}
                      </button>
                    )}
                    {bisaKeluarkan && (
                      <button
                        onClick={() => keluarkan(m, self)}
                        className="btn btn-danger btn-sm"
                      >
                        {self ? "Keluar dari organisasi" : "Keluarkan"}
                      </button>
                    )}
                  </div>
                )
              )}
            </li>
          );
        })}
      </ul>
      {confirmDialog}
    </div>
  );
}