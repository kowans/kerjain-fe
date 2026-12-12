"use client";

import { useEffect, useId, useRef } from "react";

export default function Dialog({
  open,
  title,
  children,
  confirmLabel = "Oke",
  cancelLabel = "Batal",
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const judulId = useId();
  const kotak = useRef<HTMLDivElement>(null);

  // tombol Esc menutup dialog
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCancel();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  // saat dibuka: fokus ke isian pertama (atau tombol konfirmasi),
  // kunci scroll halaman, lalu kembalikan fokus saat ditutup
  useEffect(() => {
    if (!open) return;
    const sebelumnya = document.activeElement as HTMLElement | null;
    const isian = kotak.current?.querySelector<HTMLElement>(
      "input, textarea, select"
    );
    const tombol = kotak.current?.querySelector<HTMLElement>(
      "[data-konfirmasi]"
    );
    (isian ?? tombol)?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      sebelumnya?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(42,16,23,0.45)] p-4"
      onClick={onCancel}
    >
      <div
        ref={kotak}
        role="dialog"
        aria-modal="true"
        aria-labelledby={judulId}
        className="card w-full max-w-md space-y-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={judulId} className="text-xl font-extrabold">{title}</h2>
        <div className="whitespace-pre-line text-sm">{children}</div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-outline" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            data-konfirmasi
            className={
              danger ? "btn bg-[#a3262f] hover:bg-[#861e26]" : "btn"
            }
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}