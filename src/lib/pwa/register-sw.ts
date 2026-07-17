export type SWUpdateCallback = (registration: ServiceWorkerRegistration) => void;

/** Registers /sw.js and reports when a new version is waiting to activate. */
export async function registerServiceWorker(onUpdateAvailable?: SWUpdateCallback): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

  try {
    const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });

    // A worker was already waiting before we even attached listeners (e.g. deploy happened while tab was closed).
    if (registration.waiting && navigator.serviceWorker.controller) {
      onUpdateAvailable?.(registration);
    }

    registration.addEventListener("updatefound", () => {
      const installing = registration.installing;
      if (!installing) return;
      installing.addEventListener("statechange", () => {
        if (installing.state === "installed" && navigator.serviceWorker.controller) {
          onUpdateAvailable?.(registration);
        }
      });
    });

    // Poll for updates periodically (covers long-lived tabs).
    setInterval(() => registration.update().catch(() => {}), 60 * 60 * 1000);
  } catch (err) {
    console.error("[pwa] service worker registration failed", err);
  }
}

/** Tells the waiting worker to take over, then reloads once it does. */
export function activateUpdate(registration: ServiceWorkerRegistration): void {
  const waiting = registration.waiting;
  if (!waiting) return;
  waiting.postMessage({ type: "SKIP_WAITING" });
  waiting.addEventListener("statechange", () => {
    if (waiting.state === "activated") window.location.reload();
  });
}

/* --------------------------- Install prompt (A2HS) --------------------------- */

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function listenForInstallPrompt(cb: (event: BeforeInstallPromptEvent) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (e: Event) => {
    e.preventDefault();
    cb(e as BeforeInstallPromptEvent);
  };
  window.addEventListener("beforeinstallprompt", handler);
  return () => window.removeEventListener("beforeinstallprompt", handler);
}
