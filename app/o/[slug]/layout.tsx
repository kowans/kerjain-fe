import { Suspense } from "react";
import { Memuat } from "@/components/Status";
import TenantShell from "@/components/TenantShell";

export default function TenantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
        fallback={
            <div className="px-6 md:px-10">
            <Memuat />
          </div>
        }
        >
      <TenantShell>{children}</TenantShell>
    </Suspense>
  );
}
