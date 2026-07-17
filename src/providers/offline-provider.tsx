"use client";
import { ReactNode } from "react";
import { NetworkProvider } from "./network-provider";
import { SyncProvider } from "./sync-provider";
import { PWAProvider } from "./pwa-provider";

/** Mount once in the root layout, inside the existing Providers. Composes network/sync/PWA concerns without touching any page. */
export function OfflineProvider({ children }: { children: ReactNode }) {
  return (
    <NetworkProvider>
      <SyncProvider>
        <PWAProvider>{children}</PWAProvider>
      </SyncProvider>
    </NetworkProvider>
  );
}
