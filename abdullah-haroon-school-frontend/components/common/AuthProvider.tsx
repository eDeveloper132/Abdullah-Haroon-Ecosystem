"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import type { UserRole } from "../../utils/auth";
import { normalizeRole } from "../../utils/rbac";

export interface AuthUser {
  id: string;
  name: string;
  email?: string;
  role: UserRole;
  gr_number?: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  refreshAuth: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/check", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.authenticated && data?.user) {
        setUser({
          id: String(data.user.id || ""),
          name: String(data.user.name || "User"),
          email: typeof data.user.email === "string" ? data.user.email : undefined,
          role: normalizeRole(data.user.role),
          gr_number:
            typeof data.user.gr_number === "string" && data.user.gr_number.trim()
              ? data.user.gr_number.trim()
              : null,
        });
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (pathname === "/login") {
      setUser(null);
      setLoading(false);
      return;
    }
    refreshAuth();
  }, [pathname, refreshAuth]);

  return (
    <AuthContext.Provider value={{ user, loading, refreshAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
