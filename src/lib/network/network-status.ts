export type NetworkQuality = "offline" | "slow" | "fast";

type Listener = (online: boolean) => void;

/** Thin wrapper around browser online/offline events so hooks don't touch window directly. */
export function subscribeToNetworkStatus(listener: Listener): () => void {
  if (typeof window === "undefined") return () => {};
  const onOnline = () => listener(true);
  const onOffline = () => listener(false);
  window.addEventListener("online", onOnline);
  window.addEventListener("offline", onOffline);
  return () => {
    window.removeEventListener("online", onOnline);
    window.removeEventListener("offline", onOffline);
  };
}

export function isOnlineNow(): boolean {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine;
}

/** Reads the Network Information API when available (Chrome/Android). Falls back to a simple online/offline read. */
export function readConnectionEffectiveType(): string | null {
  if (typeof navigator === "undefined") return null;
  const nav = navigator as Navigator & { connection?: { effectiveType?: string; saveData?: boolean } };
  return nav.connection?.effectiveType ?? null;
}

/** Small real-world ping used to distinguish "technically online" from "actually reachable". */
export async function pingServer(timeoutMs = 4000): Promise<boolean> {
  if (!isOnlineNow()) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch("/api/ping", { method: "HEAD", cache: "no-store", signal: controller.signal });
    return res.ok || res.status === 404; // 404 still proves the server answered
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export function classifyQuality(effectiveType: string | null, online: boolean): NetworkQuality {
  if (!online) return "offline";
  if (effectiveType === "slow-2g" || effectiveType === "2g") return "slow";
  return "fast";
}
