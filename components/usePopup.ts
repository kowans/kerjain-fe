"use client";

import { useLayoutEffect, useState } from "react";

export type Rata = "start" | "end";

const JARAK = 6; // jarak popup dari tombol pemicu (px)
const TEPI = 8; // jarak minimal dari tepi layar (px)
const TERSEMBUNYI: React.CSSProperties = {
  top: -9999,
  left: -9999,
  visibility: "hidden",
};

// posisi popup (menu atau daftar pilihan) yang menempel ke tombol pemicu:
// - rata kiri (start) atau rata kanan (end) dengan tombol
// - minimal selebar tombol
// - pindah ke atas kalau di bawah tidak muat
// - tidak pernah keluar dari layar, ikut bergeser saat halaman di-scroll
export function usePopup(
  buka: boolean,
  pemicu: React.RefObject<HTMLElement | null>,
  kotak: React.RefObject<HTMLElement | null>,
  rata: Rata = "start"
) {
  const [gaya, setGaya] = useState<React.CSSProperties>(TERSEMBUNYI);

  useLayoutEffect(() => {
    if (!buka) return;
    function hitung() {
      const t = pemicu.current;
      const m = kotak.current;
      if (!t || !m) return;
      const r = t.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const minLebar = Math.min(r.width, vw - TEPI * 2);
      const lebar = Math.min(Math.max(m.offsetWidth, minLebar), vw - TEPI * 2);

      let left = rata === "end" ? r.right - lebar : r.left;
      left = Math.min(Math.max(TEPI, left), vw - lebar - TEPI);

      const ruangBawah = vh - r.bottom - JARAK - TEPI;
      const ruangAtas = r.top - JARAK - TEPI;
      const tinggi = m.scrollHeight;
      const keAtas = tinggi > ruangBawah && ruangAtas > ruangBawah;
      const maxHeight = Math.max(120, keAtas ? ruangAtas : ruangBawah);
      const top = keAtas
        ? Math.max(TEPI, r.top - JARAK - Math.min(tinggi, maxHeight))
        : r.bottom + JARAK;

      setGaya({ top, left, minWidth: minLebar, maxWidth: vw - TEPI * 2, maxHeight });
    }
    // hitung sekali sebelum browser menggambar, lalu ikuti scroll dan resize
    const raf = requestAnimationFrame(hitung);
    hitung();
    window.addEventListener("scroll", hitung, true);
    window.addEventListener("resize", hitung);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", hitung, true);
      window.removeEventListener("resize", hitung);
      setGaya(TERSEMBUNYI);
    };
  }, [buka, pemicu, kotak, rata]);

  return gaya;
}

// kelas bersama supaya semua popup terlihat sama
export const KELAS_POPUP =
  "fixed z-[60] overflow-y-auto rounded-xl border-2 border-[var(--ink)] bg-white p-1.5 shadow-[0_3px_0_rgba(42,16,23,0.9),0_18px_36px_-18px_rgba(42,16,23,0.5)]";

export const KELAS_ITEM =
  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium outline-none";
