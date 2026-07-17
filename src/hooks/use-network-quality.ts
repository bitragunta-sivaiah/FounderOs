"use client";
import { useEffect, useState } from "react";
import { classifyQuality, readConnectionEffectiveType } from "@/lib/network/network-status";
import { useOnlineStatus } from "./use-online-status";
import type { NetworkQuality } from "@/lib/network/network-status";

export function useNetworkQuality(): NetworkQuality {
  const { isOnline } = useOnlineStatus();
  const [quality, setQuality] = useState<NetworkQuality>("fast");

  useEffect(() => {
    // Reads navigator.connection, unavailable during SSR.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuality(classifyQuality(readConnectionEffectiveType(), isOnline));
    const nav = navigator as Navigator & { connection?: EventTarget };
    const conn = nav.connection;
    if (!conn) return;
    const onChange = () => setQuality(classifyQuality(readConnectionEffectiveType(), isOnline));
    conn.addEventListener("change", onChange);
    return () => conn.removeEventListener("change", onChange);
  }, [isOnline]);

  return quality;
}
