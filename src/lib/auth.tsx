import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { trpc } from "@/providers/trpc";

type AuthUser = { id: number; email: string; role: string };
type AuthTenant = { id: number; name: string; slug: string };

interface AuthContextValue {
  user: AuthUser | null | undefined;
  tenant: AuthTenant | null | undefined;
  isLoading: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue>({
  user: undefined,
  tenant: undefined,
  isLoading: true,
  isAuthenticated: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, isLoading } = trpc.auth.me.useQuery(undefined, {
    retry: false,
    // Don't spam the server with retries on 401
    retryOnMount: false,
  });

  return (
    <AuthContext.Provider
      value={{
        user: data?.user ?? null,
        tenant: data?.tenant ?? null,
        isLoading,
        isAuthenticated: !!data?.user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
