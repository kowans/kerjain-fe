"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import Avatar from "@/components/Avatar";
import Ikon from "@/components/Ikon";
import MenuAksi from "@/components/MenuAksi";
import { KELAS_POPUP, usePopup } from "@/components/usePopup";
import { createPortal } from "react-dom";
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
  const bellRef = useRef<HTMLButtonElement>(null);
  const bellPanel = useRef<HTMLDivElement>(null);
  const gayaBell = usePopup(bellOpen, bellRef, bellPanel, "end");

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
      const t = e.target as Node;
      if (!bellRef.current?.contains(t) && !bellPanel.current?.contains(t))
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
  const myRole =
    me?.memberships.find((m) => m.org.slug === slug)?.role ?? null;
  const org = me?.memberships.find((m) => m.org.slug === slug)?.org ?? null;

  // menu utama: yang dipakai hampir setiap hari oleh semua anggota
  const utama = [
    { href: base, label: "Beranda", ikon: "beranda" },
    { href: `${base}/boards`, label: "Board", ikon: "board" },
    { href: `${base}/leaderboard`, label: "Leaderboard", ikon: "piala" },
    { href: `${base}/members`, label: "Anggota", ikon: "anggota" },
  ];
  // sisanya alat pengurus yang jarang dibuka, dikumpulkan di "Lainnya"
  const lainnya = [
    // Radar hanya untuk Ketua, BPH, dan Pembina
    ...(myRole !== "member"
      ? [{ href: `${base}/radar`, label: "Workload Radar", ikon: "radar" }]
      : []),
    { href: `${base}/log`, label: "Log aktivitas", ikon: "log" },
    { href: `${base}/settings`, label: "Pengaturan", ikon: "pengaturan" },
    { href: `${base}/inspector`, label: "Inspector (demo)", ikon: "perisai" },
  ];

  function isActive(href: string) {
    return href === base ? pathname === base : pathname.startsWith(href);
  }
  const lainnyaAktif = lainnya.find((l) => isActive(l.href));

  function handleLogout() {
    clearToken();
    router.push("/masuk");
  }

  const unread = notif?.unreadCount ?? 0;
  const items = notif?.items ?? [];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-white/95 backdrop-blur">
        <div className="flex h-16 w-full items-center gap-3 px-4 sm:gap-4 md:px-10">
          <Link
            href="/orgs"
            aria-label="Kerjain, ke daftar organisasi"
            className="no-underline"
          >
            <Logo className="text-2xl sm:text-3xl" />
          </Link>

          <span aria-hidden="true" className="hidden h-6 w-px bg-[var(--line)] sm:block" />

          {/* ganti organisasi */}
          <MenuAksi
            label="Ganti organisasi"
            className="flex h-9 min-w-0 max-w-[280px] items-center gap-2 rounded-lg px-2.5 text-sm font-semibold hover:bg-[var(--soft)]"
            tombol={
              <>
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-[3px] bg-[var(--sky)]"
                />
                <span className="truncate">{org?.name ?? slug}</span>
                <Ikon nama="bawah" size={16} className="text-[var(--mute)]" />
              </>
            }
            items={[
              { judul: "Organisasimu" },
              ...(me?.memberships ?? []).map((m) => ({
                label: m.org.name,
                aktif: m.org.slug === slug,
                onPilih: () => router.push(`/o/${m.org.slug}`),
              })),
              "garis" as const,
              { label: "Lihat semua organisasi", onPilih: () => router.push("/orgs") },
              { label: "+ Buat organisasi baru", onPilih: () => router.push("/orgs/baru") },
            ]}
          />

          <div className="ml-auto flex items-center gap-1.5">
            {/* lonceng notifikasi */}
            <div className="relative">
              <button
                ref={bellRef}
                onClick={() => setBellOpen((v) => !v)}
                className="btn btn-ghost relative w-10 px-0"
                aria-label={
                  unread > 0
                    ? `Notifikasi, ${unread} belum dibaca`
                    : "Notifikasi"
                }
                aria-expanded={bellOpen}
              >
                <Ikon nama="lonceng" size={20} />
                {unread > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--wine)] px-1 text-xs font-bold text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </button>

              {bellOpen &&
                createPortal(
                <div
                  ref={bellPanel}
                  role="dialog"
                  aria-label="Notifikasi"
                  className={`${KELAS_POPUP} w-[24rem] p-2`}
                  style={gayaBell}
                >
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
                    <ul className="space-y-1">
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
              ,
                document.body
              )}
            </div>


            {/* akun */}
            <MenuAksi
              label="Menu akun"
              rata="end"
              className="flex h-10 items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-[var(--soft)]"
              tombol={
                <>
                  {me ? (
                    <Avatar
                      name={me.user.displayName}
                      color={me.user.avatarColor}
                      size="sm"
                    />
                  ) : (
                    <span className="h-8 w-8 rounded-full bg-[var(--soft)]" />
                  )}
                  <span className="hidden max-w-[140px] truncate text-sm font-medium md:inline">
                    {me?.user.displayName}
                  </span>
                  <Ikon nama="bawah" size={16} className="text-[var(--mute)]" />
                </>
              }
              items={[
                { judul: me?.user.email ?? "Akun" },
                {
                  label: "Profil saya",
                  onPilih: () => me && router.push(`${base}/members/${me.user.id}`),
                },
                {
                  label: "Pengaturan organisasi",
                  onPilih: () => router.push(`${base}/settings`),
                },
                "garis",
                { label: "Keluar", bahaya: true, onPilih: handleLogout },
              ]}
            />
          </div>
        </div>

        <nav
          aria-label="Menu organisasi"
          className="flex h-12 w-full items-stretch justify-between gap-1 overflow-x-auto px-2 sm:justify-start sm:px-4 md:px-10"
        >
          {utama.map((l) => {
            const aktif = isActive(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={aktif ? "page" : undefined}
                className={`relative inline-flex items-center gap-2 whitespace-nowrap rounded-t-lg px-3 text-sm font-semibold no-underline transition-colors ${
                  aktif
                    ? "text-[var(--wine)]"
                    : "text-[var(--mute)] hover:bg-[var(--bg)] hover:text-[var(--ink)]"
                }`}
              >
                <Ikon nama={l.ikon} />
                <span className="sr-only sm:not-sr-only">{l.label}</span>
                {aktif && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 h-[3px] rounded-full bg-[var(--wine)]"
                  />
                )}
              </Link>
            );
          })}

          <div className="relative flex items-stretch">
            <MenuAksi
              label="Menu lainnya"
              className={`relative inline-flex items-center gap-2 whitespace-nowrap rounded-t-lg px-3 text-sm font-semibold transition-colors ${
                lainnyaAktif
                  ? "text-[var(--wine)]"
                  : "text-[var(--mute)] hover:bg-[var(--bg)] hover:text-[var(--ink)]"
              }`}
              tombol={
                <>
                  {lainnyaAktif && <Ikon nama={lainnyaAktif.ikon} />}
                  <span className={lainnyaAktif ? "sr-only sm:not-sr-only" : ""}>
                    {lainnyaAktif ? lainnyaAktif.label : "Lainnya"}
                  </span>
                  <Ikon nama="bawah" size={16} />
                  {lainnyaAktif && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2 bottom-0 h-[3px] rounded-full bg-[var(--wine)]"
                    />
                  )}
                </>
              }
              items={lainnya.map((l) => ({
                label: l.label,
                aktif: isActive(l.href),
                onPilih: () => router.push(l.href),
              }))}
            />
          </div>
        </nav>
      </header>

      <main className="w-full px-6 py-8 md:px-10">{children}</main>
    </div>
  );
}
