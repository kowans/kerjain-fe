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
      await load();
    } catch (err) {
      setActionError(pesanError(err));
    } finally {
      setSaving(false);
    }
  }

  async function keluarkan(m: MemberItem, self: boolean) {
    const pesan = self
      ? "Keluar dari organisasi ini?"
      : `Keluarkan ${m.user.displayName}? Kartu miliknya jadi tanpa pemilik.`;
    if (!(await confirm(pesan, { title: "Konfirmasi" }))) return;

    setActionError("");
    try {
      await api<void>(`/o/${slug}/members/${m.user.id}`, { method: "DELETE" });
      if (self) router.push("/orgs");
      else await load();
    } catch (err) {
      // termasuk LAST_OWNER kalau mencoba mengeluarkan Ketua terakhir
      setActionError(pesanError(err));
    }
  }

  if (loading) return <p className="text-[var(--mute)]">Memuat...</p>;
  if (error?.status === 404) return <TidakDitemukan />;
  if (error) return <p className="text-[#a3262f]">{error.message}</p>;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold">Anggota &amp; role</h1>
        <p className="text-sm text-[var(--mute)]">
          Terpakai{" "}
          <span className="font-semibold text-[var(--ink)]">
            {data.usage.used}
            {data.usage.limit !== null
              ? ` dari ${data.usage.limit}`
              : " (tanpa batas)"}
          </span>{" "}
          anggota
        </p>
      </div>

      {actionError && (
        <p
          role="alert"
          className="rounded-lg border border-[#e7b4b8] bg-[#fbe9ea] px-4 py-2 text-sm font-medium text-[#a3262f]"
        >
          {actionError}
        </p>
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
                    {m.activeTasks} tugas aktif
                  </span>
                </div>
              </div>

              {editing ? (
                <div className="flex flex-wrap items-end gap-3 border-t border-[var(--line)] pt-4">
                  {isOwner && (
                    <div className="space-y-1">
                      <label className="text-sm font-medium">Role</label>
                      <select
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
                    <label className="text-sm font-medium">Divisi</label>
                    <input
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
                        Ubah
                      </button>
                    )}
                    {bisaKeluarkan && (
                      <button
                        onClick={() => keluarkan(m, self)}
                        className="btn btn-danger btn-sm"
                      >
                        {self ? "Keluar" : "Keluarkan"}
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