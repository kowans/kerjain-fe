"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import { useParams, usePathname, useRouter } from "next/navigation";
import { api, clearToken, getToken } from "@/lib/api";
import { formatWaktu } from "@/lib/helpers";
import type {
  MeResponse,
  NotificationItem,
  NotificationsResponse,
} from "@/lib/types";

export default function TenantShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const { slug } = useParams<{ slug: string }>();
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [notif, setNotif] = useState<NotificationsResponse | null>(null);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/masuk");
      return;
    }
    api<MeResponse>("/auth/me")
      .then(setMe)
      .catch(() => {});
  }, [router]);

  const loadNotif = useCallback(async () => {
    try {
      const res = await api<NotificationsResponse>(
        `/o/${slug}/notifications`
      );
      setNotif(res);
    } catch {
      // slug bukan milik user atau server belum siap: abaikan saja
      setNotif(null);
    }
  }, [slug]);

  // ambil notifikasi sekarang, lalu ulangi tiap 30 detik
  useEffect(() => {
    if (!getToken()) return;
    loadNotif();
    const timer = setInterval(() => {
      if (!document.hidden) loadNotif();
    }, 30000);
    return () => clearInterval(timer);
  }, [loadNotif]);

  // tutup dropdown lonceng saat pindah halaman
  useEffect(() => {
    setBellOpen(false);
  }, [pathname]);

  // tutup dropdown lonceng saat klik di luar atau tekan Esc
  useEffect(() => {
    if (!bellOpen) return;
    function onKlik(e: MouseEvent) {
      if (bellRef.current && !bellRef.current.contains(e.target as Node))
        setBellOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setBellOpen(false);
    }
    document.addEventListener("mousedown", onKlik);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onKlik);
      document.removeEventListener("keydown", onKey);
    };
  }, [bellOpen]);

  async function tandaiSemua() {
    try {
      await api<void>(`/o/${slug}/notifications/read`, {
        method: "POST",
        body: { all: true },
      });
    } catch {
      // abaikan, akan dicoba lagi saat klik berikutnya
    }
    loadNotif();
  }

  async function bukaNotif(n: NotificationItem) {
    if (!n.readAt) {
      try {
        await api<void>(`/o/${slug}/notifications/read`, {
          method: "POST",
          body: { ids: [n.id] },
        });
      } catch {
        // abaikan
      }
    }
    setBellOpen(false);
    router.push(`/o/${slug}/boards/${n.task.boardId}`);
    loadNotif();
  }

  const base = `/o/${slug}`;
  const links = [
    { href: base, label: "Beranda" },
    { href: `${base}/boards`, label: "Board" },
    { href: `${base}/leaderboard`, label: "Leaderboard" },
    { href: `${base}/members`, label: "Anggota" },
    { href: `${base}/radar`, label: "Radar" },
    { href: `${base}/log`, label: "Log" },
    { href: `${base}/settings`, label: "Pengaturan" },
    { href: `${base}/inspector`, label: "Inspector (demo)" },
  ];

  function isActive(href: string) {
    return href === base ? pathname === base : pathname.startsWith(href);
  }

  function handleLogout() {
    clearToken();
    router.push("/masuk");
  }

  const unread = notif?.unreadCount ?? 0;
  const items = notif?.items ?? [];

  // inisial untuk avatar, misal "Danu Pratama" -> "DP"
  const initials = (me?.user.displayName ?? "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--line)] bg-white">
        <div className="flex h-20 w-full items-center gap-5 px-6 md:px-10">
          <Link href="/orgs" aria-label="Kerjain, ke daftar organisasi">
            <Logo />
          </Link>

          {/* ganti tenant */}
          <select
            value={slug}
            onChange={(e) => {
              if (e.target.value === "__semua") router.push("/orgs");
              else router.push(`/o/${e.target.value}`);
            }}
            aria-label="Pilih organisasi"
            className="hidden h-10 min-w-0 max-w-[320px] rounded-lg sm:block border border-[#c9bcb6] bg-white px-3 text-sm font-medium"
          >
            {me?.memberships.map((m) => (
              <option key={m.org.id} value={m.org.slug}>
                {m.org.name}
              </option>
            ))}
            {/* kalau slug di URL bukan milik user, tetap tampil agar select tidak berubah sendiri */}
            {me && !me.memberships.some((m) => m.org.slug === slug) && (
              <option value={slug}>{slug}</option>
            )}
            <option value="__semua">Lihat semua organisasi…</option>
          </select>

          <div className="ml-auto flex items-center gap-3">
            {/* lonceng notifikasi */}
            <div className="relative" ref={bellRef}>
              <button
                onClick={() => setBellOpen((v) => !v)}
                className="btn btn-outline relative w-10 px-0"
                aria-label={
                  unread > 0
                    ? `Notifikasi, ${unread} belum dibaca`
                    : "Notifikasi"
                }
                aria-expanded={bellOpen}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
                {unread > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--wine)] px-1 text-xs font-bold text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 z-30 mt-2 w-96 max-w-[90vw] rounded-xl border border-[var(--line)] bg-white p-3 shadow-lg">
                  <div className="flex items-center justify-between pb-2">
                    <span className="text-sm font-semibold">Notifikasi</span>
                    {unread > 0 && (
                      <button
                        onClick={tandaiSemua}
                        className="btn btn-ghost btn-sm"
                      >
                        Tandai sudah dibaca semua
                      </button>
                    )}
                  </div>

                  {items.length === 0 ? (
                    <p className="px-1 py-3 text-sm text-[var(--mute)]">
                      Masih sepi. Kalau ada yang mencolekmu, kabarnya muncul di
                      sini.
                    </p>
                  ) : (
                    <ul className="max-h-96 space-y-1 overflow-y-auto">
                      {items.map((n) => (
                        <li key={n.id}>
                          <button
                            onClick={() => bukaNotif(n)}
                            className={`w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--soft)] ${
                              n.readAt ? "" : "bg-[#f7e6e8]"
                            }`}
                          >
                            <span className="block font-semibold">
                              {n.from.displayName} mencolekmu
                            </span>
                            <span className="block text-xs font-medium text-[var(--ink)]">
                              soal &ldquo;{n.task.title}&rdquo;
                            </span>
                            <span className="block text-[var(--mute)]">
                              {n.message}
                            </span>
                            <span className="block text-xs text-[var(--mute)]">
                              {formatWaktu(n.createdAt)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* akun */}
            <div className="flex items-center gap-2">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--apricot)] text-sm font-bold text-[var(--ink)]"
                aria-hidden="true"
              >
                {initials}
              </span>
              <span className="hidden text-sm font-medium md:inline">
                {me?.user.displayName}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="btn btn-outline"
              title="Keluar dari akun"
            >
              Keluar
            </button>
          </div>
        </div>

        <nav aria-label="Menu organisasi" className="flex h-[60px] w-full items-center gap-1 overflow-x-auto px-6 md:px-10">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={`inline-flex h-9 items-center whitespace-nowrap rounded-lg px-4 text-sm font-medium no-underline ${
                isActive(l.href)
                  ? "bg-[var(--wine)] text-white"
                  : "text-[var(--ink)] hover:bg-[var(--soft)]"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="w-full px-6 py-8 md:px-10">{children}</main>
    </div>
  );
}