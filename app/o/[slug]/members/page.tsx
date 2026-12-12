"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api, type ApiError } from "@/lib/api";
import { pesanError, ROLE_LABEL, toApiError } from "@/lib/helpers";
import { useMe } from "@/lib/useMe";
import type { MemberItem, MembersResponse, Role } from "@/lib/types";
import TidakDitemukan from "@/components/TidakDitemukan";

const ROLES: Role[] = ["owner", "admin", "member", "viewer"];

export default function MembersPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { me, role } = useMe(slug);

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
    if (!window.confirm(pesan)) return;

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

  if (loading) return <p>Memuat...</p>;
  if (error?.status === 404) return <TidakDitemukan />;
  if (error) return <p className="text-red-600">{error.message}</p>;
  if (!data) return null;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Anggota &amp; role</h1>
        <p className="text-sm text-gray-600">
          {data.usage.used}
          {data.usage.limit !== null
            ? ` dari ${data.usage.limit} anggota`
            : " anggota (tanpa batas)"}
        </p>
      </div>

      {actionError && (
        <p className="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">
          {actionError}
        </p>
      )}

      <ul className="space-y-2">
        {data.items.map((m) => {
          const self = m.user.id === me?.user.id;
          const editing = editingId === m.user.id;
          const bisaKeluarkan = self || isOwner;

          return (
            <li key={m.user.id} className="space-y-2 rounded-lg border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/o/${slug}/members/${m.user.id}`}
                  className="flex items-center gap-3"
                >
                  <span
                    className="inline-block h-8 w-8 rounded-full"
                    style={{ backgroundColor: m.user.avatarColor }}
                  />
                  <span>
                    <span className="block font-medium">
                      {m.user.displayName}
                      {self && " (kamu)"}
                    </span>
                    <span className="block text-xs text-gray-600">
                      {ROLE_LABEL[m.role]}
                      {m.division && ` · ${m.division}`}
                      {m.user.email && ` · ${m.user.email}`}
                    </span>
                  </span>
                </Link>
                <span className="text-xs text-gray-600">
                  {m.activeTasks} tugas aktif
                </span>
              </div>

              {editing ? (
                <div className="flex flex-wrap items-end gap-2">
                  {isOwner && (
                    <div className="space-y-1">
                      <label className="text-xs">Role</label>
                      <select
                        value={editRole}
                        onChange={(e) => setEditRole(e.target.value as Role)}
                        className="block rounded border p-1 text-sm"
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
                    <label className="text-xs">Divisi</label>
                    <input
                      type="text"
                      value={editDivision}
                      onChange={(e) => setEditDivision(e.target.value)}
                      placeholder="Contoh: Publikasi"
                      className="block rounded border p-1 text-sm"
                    />
                  </div>
                  <button
                    onClick={() => simpanEdit(m)}
                    disabled={saving}
                    className="rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
                  >
                    {saving ? "Menyimpan..." : "Simpan"}
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="text-sm underline"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3 text-sm">
                  {canEditDivision && (
                    <button onClick={() => mulaiEdit(m)} className="underline">
                      Ubah
                    </button>
                  )}
                  {bisaKeluarkan && (
                    <button
                      onClick={() => keluarkan(m, self)}
                      className="text-red-600 underline"
                    >
                      {self ? "Keluar" : "Keluarkan"}
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}