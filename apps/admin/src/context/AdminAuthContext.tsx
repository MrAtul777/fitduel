"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { type AdminActor, adminFetch } from "@/lib/adminApi";

interface AdminAuthValue {
  admin: AdminActor | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthValue | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [admin, setAdmin] = useState<AdminActor | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const data = await adminFetch<{ admin: AdminActor }>("/auth/me", { method: "GET" });
      setAdmin(data.admin);
    } catch {
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    if (loading) return;
    if (!admin && pathname !== "/login") {
      router.replace("/login");
    } else if (admin && pathname === "/login") {
      router.replace("/");
    }
  }, [admin, loading, pathname, router]);

  async function login(email: string, password: string) {
    const data = await adminFetch<{ admin: AdminActor }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
    setAdmin(data.admin);
    router.replace("/");
  }

  async function logout() {
    try {
      await adminFetch("/auth/logout", { method: "POST" });
    } finally {
      setAdmin(null);
      router.replace("/login");
    }
  }

  return (
    <AdminAuthContext.Provider value={{ admin, loading, login, logout, refreshSession }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within AdminAuthProvider");
  return ctx;
}
