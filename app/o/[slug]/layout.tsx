import { Suspense } from "react";
import TenantShell from "@/components/TenantShell";

export default function TenantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
        fallback={
            <p className="px-6 py-8 text-[var(--mute)] md:px-10">Memuat...</p>
        }
        >
      <TenantShell>{children}</TenantShell>
    </Suspense>
  );
}
