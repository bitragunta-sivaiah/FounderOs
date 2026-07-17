"use client";
import { createContext, useContext, ReactNode } from "react";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { useNetworkQuality } from "@/hooks/use-network-quality";
import { NetworkBanner } from "@/components/pwa/network-banner";
import type { NetworkQuality } from "@/lib/network/network-status";

interface NetworkContextValue {
  isOnline: boolean;
  quality: NetworkQuality;
}

const NetworkContext = createContext<NetworkContextValue>({ isOnline: true, quality: "fast" });

export function NetworkProvider({ children }: { children: ReactNode }) {
  const { isOnline } = useOnlineStatus();
  const quality = useNetworkQuality();

  return (
    <NetworkContext.Provider value={{ isOnline, quality }}>
      <NetworkBanner />
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetworkContext() {
  return useContext(NetworkContext);
}
