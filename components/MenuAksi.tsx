"use client";

import { useEffect, useRef, useState } from "react";
import { KELAS_ITEM, KELAS_POPUP, usePopup, type Rata } from "@/components/usePopup";
import { createPortal } from "react-dom";

export type ItemMenu =
  | {
      label: string;
      onPilih: () => void;
      aktif?: boolean; // ditandai centang (misal kolom saat ini)
      bahaya?: boolean;
      disabled?: boolean;
      warna?: string; // titik warna di kiri
    }
  | { judul: string } // judul kelompok
  | "garis";

// menu aksi (⋯, Lainnya, akun, organisasi): dirender ke <body> dengan posisi fixed
// supaya tidak terpotong papan yang bisa digeser atau kartu yang punya transform
export default function MenuAksi({
  label,
  items,
  tombol,
  className = "",
  rata = "start",
}: {
  rata?: Rata; // menu rata kiri atau kanan dengan tombol
  label: string; // label aksesibel untuk tombol pemicu
  items: ItemMenu[];
  tombol: React.ReactNode;
  className?: string;
}) {
  const [buka, setBuka] = useState(false);
  const pemicu = useRef<HTMLButtonElement>(null);
  const kotak = useRef<HTMLDivElement>(null);

  const gaya = usePopup(buka, pemicu, kotak, rata);

  useEffect(() => {
    if (!buka) return;
    // fokus ke item pertama yang bisa dipilih
    kotak.current
      ?.querySelector<HTMLButtonElement>("button:not([disabled])")
      ?.focus();

    function tutup() {
      setBuka(false);
    }
    function onKlik(e: MouseEvent) {
      const t = e.target as Node;
      if (!kotak.current?.contains(t) && !pemicu.current?.contains(t)) tutup();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        tutup();
        pemicu.current?.focus();
      }
      // panah atas/bawah untuk pindah antar item
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const semua = Array.from(
          kotak.current?.querySelectorAll<HTMLButtonElement>(
            "button:not([disabled])"
          ) ?? []
        );
        const i = semua.indexOf(document.activeElement as HTMLButtonElement);
        const j =
          e.key === "ArrowDown"
            ? (i + 1) % semua.length
            : (i - 1 + semua.length) % semua.length;
        semua[j]?.focus();
      }
    }
    document.addEventListener("mousedown", onKlik);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onKlik);
      document.removeEventListener("keydown", onKey);
    };
  }, [buka]);

  return (
    <>
      <button
        ref={pemicu}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={buka}
        onClick={(e) => {
          e.stopPropagation();
          setBuka((v) => !v);
        }}
        className={className}
      >
        {tombol}
      </button>

      {buka &&
        createPortal(
        <div
          ref={kotak}
          role="menu"
          aria-label={label}
          onClick={(e) => e.stopPropagation()}
          className={`${KELAS_POPUP} w-max min-w-[13rem]`}
          style={gaya}
        >
          {items.map((it, i) => {
            if (it === "garis")
              return (
                <div
                  key={i}
                  role="separator"
                  className="my-1 h-px bg-[var(--line)]"
                />
              );
            if ("judul" in it)
              return (
                <p
                  key={i}
                  className="px-2.5 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--mute)]"
                >
                  {it.judul}
                </p>
              );
            return (
              <button
                key={i}
                type="button"
                role={it.aktif !== undefined ? "menuitemradio" : "menuitem"}
                aria-checked={it.aktif}
                disabled={it.disabled}
                onClick={() => {
                  setBuka(false);
                  it.onPilih();
                }}
                className={`${KELAS_ITEM} hover:bg-[var(--soft)] focus-visible:bg-[var(--soft)] disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent ${
                  it.bahaya ? "text-[#a3262f] hover:bg-[#fbe9ea]" : ""
                }`}
              >
                {it.warna && (
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-[rgba(42,16,23,0.25)]"
                    style={{ backgroundColor: it.warna }}
                  />
                )}
                <span className="flex-1">{it.label}</span>
                {it.aktif && (
                  <span aria-hidden="true" className="text-xs font-bold">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>,
          document.body
        )}
    </>
  );
}
