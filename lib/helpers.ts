import { ApiError } from "@/lib/api";
import type { Col } from "@/lib/types";

export const COL_LABEL: Record<Col, string> = {
  ide: "Ide",
  dikerjain: "Dikerjain",
  review: "Review",
  beres: "Beres",
  butuh_bantuan: "Butuh Bantuan",
};

// pilihan ukuran tugas, dipakai di form tambah tugas dan panel detail
export const OPSI_UKURAN = [
  { value: "S", label: "S, ringan", keterangan: "10 XP" },
  { value: "M", label: "M, sedang", keterangan: "25 XP" },
  { value: "L", label: "L, berat", keterangan: "50 XP" },
];

// pesan cadangan kalau error tidak punya pesan dari server
export const PESAN_UMUM = "Ada yang tidak beres. Coba lagi sebentar, ya.";

export const ROLE_LABEL: Record<string, string> = {
  owner: "Ketua",
  admin: "BPH",
  member: "Staf",
  viewer: "Pembina",
};

export const ACTION_LABEL: Record<string, string> = {
  "member.joined": "Anggota baru masuk",
  "member.left": "Anggota keluar",
  "member.role_changed": "Role diganti",
  "board.created": "Board baru dibuat",
  "board.archived": "Board diarsipkan",
  "task.created": "Tugas baru ditambahkan",
  "task.moved": "Tugas dipindah",
  "task.thrown": "Tugas dilempar minta bantuan",
  "task.caught": "Tugas diambil alih",
  "task.deleted": "Tugas dihapus",
  "nudge.sent": "Ada yang dicolek",
  "plan.changed": "Paket diganti",
  "quota.blocked": "Ditahan karena kuota penuh",
  "org.updated": "Pengaturan organisasi diubah",
  "access.denied": "Akses ditolak",
};

// ambil pesan error dari API, termasuk pesan per field kalau ada
export function pesanError(err: unknown): string {
  if (err instanceof ApiError) {
    const fields = err.details?.fields as Record<string, string> | undefined;
    const detail = fields ? Object.values(fields).join(" ") : "";
    return detail || err.message;
  }
  return PESAN_UMUM;
}

export function toApiError(err: unknown): ApiError {
  return err instanceof ApiError
    ? err
    : new ApiError(0, "INTERNAL", PESAN_UMUM);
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

const BULAN = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];

// "2026-12-20" -> "20 Des 2026" (atau "20 Des" kalau tahunnya sama dengan sekarang)
export function formatTanggal(ymd: string | null | undefined): string {
  if (!ymd) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd);
  if (!m) return ymd;
  const [, y, mo, d] = m;
  const tahunIni = String(new Date().getFullYear());
  const bulan = BULAN[Number(mo) - 1] ?? mo;
  return y === tahunIni ? `${Number(d)} ${bulan}` : `${Number(d)} ${bulan} ${y}`;
}

// sisa hari menuju acara, dalam bahasa sehari-hari
export function labelHari(daysLeft: number | null | undefined): string | null {
  if (daysLeft === null || daysLeft === undefined) return null;
  if (daysLeft > 1) return `${daysLeft} hari lagi`;
  if (daysLeft === 1) return "Besok";
  if (daysLeft === 0) return "Hari ini";
  return "Sudah lewat";
}

const PLAN_LABEL: Record<string, string> = {
  free: "Free",
  pro: "Pro",
  kampus: "Kampus",
};

// kunci kolom/role/paket dari server -> label yang dibaca manusia
function namaNilai(v: string): string {
  return COL_LABEL[v as Col] ?? ROLE_LABEL[v] ?? PLAN_LABEL[v] ?? v;
}

// ringkasan isi meta supaya mudah dibaca (bukan JSON mentah)
export function ringkas(it: {
  action?: string;
  meta?: Record<string, unknown> | null;
}): string {
  const m = it.meta ?? {};
  const bagian: string[] = [];
  if (it.action === "access.denied")
    return "mencoba membuka data yang bukan haknya";
  if (typeof m.title === "string") bagian.push(`"${m.title}"`);
  if (typeof m.name === "string") bagian.push(`"${m.name}"`);
  if (typeof m.from === "string" && typeof m.to === "string")
    bagian.push(`${namaNilai(m.from)} → ${namaNilai(m.to)}`);
  else if (typeof m.from === "string") bagian.push(`dari ${namaNilai(m.from)}`);
  if (typeof m.note === "string") bagian.push(`catatan: ${m.note}`);
  if (m.code === "QUOTA_BOARDS") bagian.push("kuota board penuh");
  if (m.code === "QUOTA_MEMBERS") bagian.push("kuota anggota penuh");
  if (typeof m.downgradeTo === "string")
    bagian.push(`saat turun ke ${namaNilai(m.downgradeTo)}`);
  if (m.inviteRotated === true) bagian.push("kode undangan diganti");
  if (m.by === "self") bagian.push("keluar sendiri");
  if (m.by === "owner") bagian.push("dikeluarkan Ketua");
  // path API dan ID mentah (meta.path, meta.to berisi UUID, dst.) sengaja
  // tidak ditampilkan: itu catatan teknis server, bukan untuk dibaca anggota
  return bagian.join(" · ");
}
