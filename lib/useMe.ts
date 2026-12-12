"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { MeResponse, Role } from "@/lib/types";

export function useMe(slug: string) {
  const [me, setMe] = useState<MeResponse | null>(null);

  useEffect(() => {
    api<MeResponse>("/auth/me")
      .then(setMe)
      .catch(() => {});
  }, []);

  const role: Role | null =
    me?.memberships.find((m) => m.org.slug === slug)?.role ?? null;

  return { me, role };
}