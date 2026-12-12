"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { KELAS_ITEM, KELAS_POPUP, usePopup, type Rata } from "@/components/usePopup";

export type OpsiPilihan = {
  value: string;
  label: string;
  keterangan?: string; // teks kecil di kanan, misal "25 XP"
  warna?: string; // titik warna di kiri
};

// pengganti <select> bawaan browser: tampilannya sama dengan menu lain,
// daftar pilihan menempel pas di bawah tombol dan selebar tombol,
// dan tetap bisa dipakai dengan keyboard (panah, Home/End, Enter, Esc, ketik huruf)
export default function Pilihan({
  value,
  onChange,
  options,
  id,
  label,
  disabled = false,
  placeholder = "Pilih...",
  className = "",
  ukuran = "md",
  rata = "start",
}: {
  value: string;
  onChange: (v: string) => void;
  options: OpsiPilihan[];
  id?: string; // supaya <label htmlFor> tetap nyambung
  label?: string; // label aksesibel kalau tidak ada <label>
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  ukuran?: "sm" | "md";
  rata?: Rata;
}) {
  const [buka, setBuka] = useState(false);
  const [sorot, setSorot] = useState(0);
  const pemicu = useRef<HTMLButtonElement>(null);
  const kotak = useRef<HTMLUListElement>(null);
  const ketikan = useRef({ teks: "", waktu: 0 });
  const listId = useId();
  const gaya = usePopup(buka, pemicu, kotak, rata);

  const terpilih = options.find((o) => o.value === value);

  function bukaDaftar() {
    if (disabled) return;
    const i = options.findIndex((o) => o.value === value);
    setSorot(i >= 0 ? i : 0);
    setBuka(true);
  }

  function pilih(i: number) {
    const o = options[i];
    if (!o) return;
    setBuka(false);
    pemicu.current?.focus();
    if (o.value !== value) onChange(o.value);
  }

  // klik di luar menutup daftar
  useEffect(() => {
    if (!buka) return;
    function onKlik(e: MouseEvent) {
      const t = e.target as Node;
      if (!kotak.current?.contains(t) && !pemicu.current?.contains(t))
        setBuka(false);
    }
    document.addEventListener("mousedown", onKlik);
    return () => document.removeEventListener("mousedown", onKlik);
  }, [buka]);

  // item yang disorot selalu kelihatan
  useEffect(() => {
    if (!buka) return;
    kotak.current
      ?.querySelector<HTMLElement>(`[data-i="${sorot}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [buka, sorot]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;
    const n = options.length;
    if (!buka) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        bukaDaftar();
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSorot((i) => Math.min(n - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSorot((i) => Math.max(0, i - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setSorot(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setSorot(n - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pilih(sorot);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation(); // jangan ikut menutup dialog/panel di belakangnya
      setBuka(false);
    } else if (e.key === "Tab") {
      setBuka(false);
    } else if (e.key.length === 1) {
      // ketik huruf untuk lompat ke pilihan yang cocok
      const now = Date.now();
      const k = ketikan.current;
      k.teks = now - k.waktu > 600 ? e.key.toLowerCase() : k.teks + e.key.toLowerCase();
      k.waktu = now;
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(k.teks));
      if (i >= 0) setSorot(i);
    }
  }

  const tinggi = ukuran === "sm" ? "h-8 text-xs" : "h-10 text-sm";

  return (
    <>
      <button
        ref={pemicu}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={buka}
        aria-controls={buka ? listId : undefined}
        aria-activedescendant={buka ? `${listId}-${sorot}` : undefined}
        aria-label={label}
        disabled={disabled}
        onClick={() => (buka ? setBuka(false) : bukaDaftar())}
        onKeyDown={onKeyDown}
        className={`flex items-center gap-2 rounded-[10px] border-[1.5px] border-[var(--ink)] bg-white px-3 text-left font-medium transition-colors hover:bg-[var(--bg)] disabled:cursor-default disabled:border-[var(--line)] disabled:bg-[var(--soft)] disabled:hover:bg-[var(--soft)] ${tinggi} ${className}`}
      >
        {terpilih?.warna && (
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: terpilih.warna }}
          />
        )}
        <span className={`min-w-0 flex-1 truncate ${terpilih ? "" : "text-[var(--mute)]"}`}>
          {terpilih?.label ?? placeholder}
        </span>
        {terpilih?.keterangan && (
          <span className="shrink-0 text-xs text-[var(--mute)]">
            {terpilih.keterangan}
          </span>
        )}
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`shrink-0 text-[var(--mute)] transition-transform ${buka ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {buka &&
        createPortal(
          <ul
            ref={kotak}
            id={listId}
            role="listbox"
            aria-label={label}
            className={KELAS_POPUP}
            style={gaya}
          >
            {options.map((o, i) => {
              const aktif = o.value === value;
              return (
                <li
                  key={o.value}
                  id={`${listId}-${i}`}
                  data-i={i}
                  role="option"
                  aria-selected={aktif}
                  onMouseEnter={() => setSorot(i)}
                  onMouseDown={(e) => e.preventDefault()} // fokus tetap di tombol
                  onClick={() => pilih(i)}
                  className={`${KELAS_ITEM} cursor-pointer ${
                    i === sorot ? "bg-[var(--soft)]" : ""
                  } ${aktif ? "font-semibold" : ""}`}
                >
                  {o.warna && (
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: o.warna }}
                    />
                  )}
                  <span className="flex-1">{o.label}</span>
                  {o.keterangan && (
                    <span className="text-xs text-[var(--mute)]">{o.keterangan}</span>
                  )}
                  <span aria-hidden="true" className="w-3 text-xs font-bold">
                    {aktif ? "✓" : ""}
                  </span>
                </li>
              );
            })}
          </ul>,
          document.body
        )}
    </>
  );
}
