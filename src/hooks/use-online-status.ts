"use client";
import { useEffect, useState } from "react";
import { isOnlineNow, subscribeToNetworkStatus } from "@/lib/network/network-status";

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(true); // assume online during SSR/first paint
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    // Reads a browser API unavailable during SSR; must happen after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsOnline(isOnlineNow());
    return subscribeToNetworkStatus((online) => {
      setIsOnline(online);
      if (!online) setWasOffline(true);
    });
  }, []);

  return { isOnline, wasOffline, clearWasOffline: () => setWasOffline(false) };
}
