"use client";
import { createContext, useContext, ReactNode } from "react";
import { useBackgroundSync } from "@/hooks/use-background-sync";
import { useSync } from "@/hooks/use-sync";

interface SyncContextValue {
  isSyncing: boolean;
  pendingCount: number;
  syncNow: () => Promise<unknown>;
}

const SyncContext = createContext<SyncContextValue>({
  isSyncing: false,
  pendingCount: 0,
  syncNow: async () => undefined,
});

export function SyncProvider({ children }: { children: ReactNode }) {
  const { isSyncing, pendingCount } = useBackgroundSync();
  const { syncNow } = useSync();

  return <SyncContext.Provider value={{ isSyncing, pendingCount, syncNow }}>{children}</SyncContext.Provider>;
}

export function useSyncContext() {
  return useContext(SyncContext);
}
