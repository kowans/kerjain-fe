import { ApiError } from "@/lib/api";

export const ROLE_LABEL: Record<string, string> = {
  owner: "Ketua",
  admin: "BPH",
  member: "Staf",
  viewer: "Pembina",
};

export const ACTION_LABEL: Record<string, string> = {
  "member.joined": "Anggota bergabung",
  "member.left": "Anggota keluar",
  "member.role_changed": "Role diubah",
  "board.created": "Board dibuat",
  "board.archived": "Board diarsipkan",
  "task.created": "Tugas dibuat",
  "task.moved": "Tugas dipindah",
  "task.thrown": "Tugas dilempar",
  "task.caught": "Tugas ditangkap",
  "task.deleted": "Tugas dihapus",
  "nudge.sent": "Colek terkirim",
  "plan.changed": "Paket diubah",
  "quota.blocked": "Kuota menolak aksi",
  "access.denied": "Akses ditolak",
};

// ambil pesan error dari API, termasuk pesan per field kalau ada
export function pesanError(err: unknown): string {
  if (err instanceof ApiError) {
    const fields = err.details?.fields as Record<string, string> | undefined;
    const detail = fields ? Object.values(fields).join(" ") : "";
    return detail || err.message;
  }
  return "Terjadi kesalahan.";
}

export function toApiError(err: unknown): ApiError {
  return err instanceof ApiError
    ? err
    : new ApiError(0, "INTERNAL", "Terjadi kesalahan.");
}

// "2026-12-11T05:02:00Z" -> "11 Des, 12.02" (jam WIB)
export function formatWaktu(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ringkasan isi meta supaya mudah dibaca
export function ringkas(it: {
  meta?: Record<string, unknown> | null;
}): string {
  const m = it.meta ?? {};
  const bagian: string[] = [];
  if (typeof m.title === "string") bagian.push(`"${m.title}"`);
  if (typeof m.from === "string" && typeof m.to === "string")
    bagian.push(`${m.from} → ${m.to}`);
  if (typeof m.path === "string") bagian.push(m.path);
  if (bagian.length === 0 && Object.keys(m).length > 0)
    return JSON.stringify(m);
  return bagian.join(" · ");
}