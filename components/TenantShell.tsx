"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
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
    { href: `${base}/inspector`, label: "Inspector" },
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

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 p-3">
          <Link href="/orgs" className="font-bold">
            Kerjain
          </Link>

          {/* ganti tenant */}
          <select
            value={slug}
            onChange={(e) => {
              if (e.target.value === "__semua") router.push("/orgs");
              else router.push(`/o/${e.target.value}`);
            }}
            className="rounded border p-1 text-sm"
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
            <option value="__semua">Semua organisasi…</option>
          </select>

          <div className="ml-auto flex items-center gap-3 text-sm">
            {/* lonceng notifikasi */}
            <div className="relative">
              <button
                onClick={() => setBellOpen((v) => !v)}
                className="relative rounded border px-2 py-1"
                aria-label="Notifikasi"
              >
                🔔
                {unread > 0 && (
                  <span className="absolute -right-2 -top-2 rounded-full bg-red-600 px-1.5 text-xs text-white">
                    {unread}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 z-30 mt-2 w-80 rounded-lg border bg-white p-2 shadow-lg">
                  <div className="flex items-center justify-between px-1 pb-2">
                    <span className="text-sm font-semibold">Notifikasi</span>
                    {unread > 0 && (
                      <button
                        onClick={tandaiSemua}
                        className="text-xs underline"
                      >
                        Tandai semua dibaca
                      </button>
                    )}
                  </div>

                  {items.length === 0 ? (
                    <p className="p-2 text-xs text-gray-600">
                      Belum ada notifikasi.
                    </p>
                  ) : (
                    <ul className="max-h-80 space-y-1 overflow-y-auto">
                      {items.map((n) => (
                        <li key={n.id}>
                          <button
                            onClick={() => bukaNotif(n)}
                            className={`w-full rounded p-2 text-left text-xs hover:bg-gray-50 ${
                              n.readAt ? "" : "bg-amber-50"
                            }`}
                          >
                            <span className="block font-medium">
                              {n.from.displayName} mencolek kamu
                            </span>
                            <span className="block text-gray-600">
                              {n.message}
                            </span>
                            <span className="block text-gray-500">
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

            <span className="text-gray-600">{me?.user.displayName}</span>
            <button onClick={handleLogout} className="underline">
              Keluar
            </button>
          </div>
        </div>

        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 pb-2 text-sm">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded px-3 py-1 ${
                isActive(l.href) ? "bg-black text-white" : "hover:bg-gray-100"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl p-4">{children}</main>
    </div>
  );
}