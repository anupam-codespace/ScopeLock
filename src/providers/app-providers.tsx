"use client";

import * as React from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster, toast } from "sonner";
import { TooltipProvider } from "@/components/ui/controls";
import { authService, resetDemoDb } from "@/services";
import type { UserProfile, UserRole } from "@/types/domain";

interface SessionContextValue {
  user: UserProfile | null;
  role: UserRole;
  isLoading: boolean;
  switchRole: (role: UserRole) => Promise<void>;
  refreshUser: () => Promise<void>;
  resetDemoData: () => void;
}

const SessionContext = React.createContext<SessionContextValue | null>(null);

function SessionProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = React.useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  const loadUser = React.useCallback(async () => {
    try {
      const current = await authService.getCurrentUser();
      setUser(current);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadUser();
  }, [loadUser]);

  const switchRole = React.useCallback(
    async (role: UserRole) => {
      const updated = await authService.switchDemoRole(role);
      setUser(updated);
      await qc.invalidateQueries();
      toast.success(
        role === "pro"
          ? `Switched demo view to Creative Professional (${updated.name})`
          : `Switched demo view to Client (${updated.name})`
      );
    },
    [qc]
  );

  const resetDemoData = React.useCallback(() => {
    resetDemoDb();
    void loadUser();
    void qc.invalidateQueries();
    toast.success("Demo workspace reset to initial sample state.");
  }, [loadUser, qc]);

  const value = React.useMemo<SessionContextValue>(
    () => ({
      user,
      role: user?.role ?? "pro",
      isLoading,
      switchRole,
      refreshUser: loadUser,
      resetDemoData,
    }),
    [user, isLoading, switchRole, loadUser, resetDemoData]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = React.useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside AppProviders");
  return ctx;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 0,
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={200}>
        <SessionProvider>
          {children}
          <Toaster
            position="bottom-right"
            richColors
            toastOptions={{
              className: "font-sans",
            }}
          />
        </SessionProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
