"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { listenForInstallPrompt, BeforeInstallPromptEvent } from "@/lib/pwa/register-sw";
import { getSetting, setSetting } from "@/lib/indexeddb/db";

export function InstallPrompt() {
  const [deferredEvent, setDeferredEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true); // hidden until we confirm it wasn't dismissed before

  useEffect(() => {
    getSetting<boolean>("installPromptDismissed").then((v) => setDismissed(Boolean(v)));
    return listenForInstallPrompt((event) => setDeferredEvent(event));
  }, []);

  async function handleInstall() {
    if (!deferredEvent) return;
    await deferredEvent.prompt();
    const choice = await deferredEvent.userChoice;
    if (choice.outcome === "accepted" || choice.outcome === "dismissed") {
      setDeferredEvent(null);
    }
  }

  async function handleLater() {
    setDeferredEvent(null); // ask again next session, don't persist dismissal
  }

  async function handleNever() {
    await setSetting("installPromptDismissed", true);
    setDismissed(true);
    setDeferredEvent(null);
  }

  const visible = Boolean(deferredEvent) && !dismissed;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 26 }}
          className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-lg dark:border-neutral-800 dark:bg-neutral-900 sm:inset-x-auto sm:right-4"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-900">
            <Download className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium">Install FounderOS</p>
            <p className="text-xs text-neutral-500">Add it to your device for a faster, offline-ready experience.</p>
          </div>
          <div className="flex shrink-0 flex-col gap-1">
            <Button size="sm" onClick={handleInstall}>Install</Button>
            <Button size="sm" variant="ghost" onClick={handleLater}>Later</Button>
          </div>
          <button
            aria-label="Don't show install prompt again"
            onClick={handleNever}
            className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
