"use client";

import { useCallback, useRef, useState } from "react";
import Dialog from "@/components/Dialog";

type Opsi = { title?: string; confirmLabel?: string; danger?: boolean };

export function useConfirm() {
  const [state, setState] = useState<{
    message: string;
    title: string;
    confirmLabel: string;
    danger: boolean;
  } | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  // dipakai seperti window.confirm, tapi harus di-await
  const confirm = useCallback((message: string, opts?: Opsi) => {
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
      setState({
        message,
        title: opts?.title ?? "Konfirmasi",
        confirmLabel: opts?.confirmLabel ?? "Ya, lanjut",
        danger: opts?.danger ?? false,
      });
    });
  }, []);

  function close(result: boolean) {
    resolver.current?.(result);
    resolver.current = null;
    setState(null);
  }

  const confirmDialog = (
    <Dialog
      open={state !== null}
      title={state?.title ?? ""}
      confirmLabel={state?.confirmLabel}
      danger={state?.danger}
      onConfirm={() => close(true)}
      onCancel={() => close(false)}
    >
      <p className="text-[var(--mute)]">{state?.message}</p>
    </Dialog>
  );

  return { confirm, confirmDialog };
}