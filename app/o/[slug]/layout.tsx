import { Suspense } from "react";
import TenantShell from "@/components/TenantShell";

export default function TenantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<p className="p-4">Memuat...</p>}>
      <TenantShell>{children}</TenantShell>
    </Suspense>
  );
}