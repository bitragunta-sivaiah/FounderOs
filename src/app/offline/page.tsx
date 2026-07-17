"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { WifiOff, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSetting } from "@/lib/indexeddb/db";
import { useOnlineStatus } from "@/hooks/use-online-status";

export default function OfflinePage() {
  const { isOnline } = useOnlineStatus();
  const [lastSynced, setLastSynced] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    getSetting<string>("lastSyncedAt").then((v) => setLastSynced(v ?? null));
  }, []);

  useEffect(() => {
    if (isOnline) window.location.href = "/dashboard";
  }, [isOnline]);

  async function handleRetry() {
    setRetrying(true);
    await new Promise((r) => setTimeout(r, 400));
    window.location.reload();
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-white px-6 text-center dark:bg-neutral-950">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 16 }}
        className="flex h-24 w-24 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-900"
      >
        <motion.div
          animate={{ rotate: [0, -8, 8, -8, 0] }}
          transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 2 }}
        >
          <WifiOff className="h-10 w-10 text-neutral-400" />
        </motion.div>
      </motion.div>

      <div className="max-w-sm">
        <h1 className="text-xl font-semibold">You&apos;re offline</h1>
        <p className="mt-2 text-sm text-neutral-500">
          No connection right now, but FounderOS keeps working. Anything you create or edit is saved on this
          device and will sync automatically the moment you&apos;re back online.
        </p>
        {lastSynced && (
          <p className="mt-3 text-xs text-neutral-400">Last synced {new Date(lastSynced).toLocaleString()}</p>
        )}
      </div>

      <div className="flex gap-2">
        <Button onClick={handleRetry} disabled={retrying}>
          <motion.span
            animate={retrying ? { rotate: 360 } : {}}
            transition={{ duration: 0.6, repeat: retrying ? Infinity : 0, ease: "linear" }}
            className="inline-flex"
          >
            <RotateCw className="h-4 w-4" />
          </motion.span>
          Retry
        </Button>
        <Button variant="outline" onClick={() => (window.location.href = "/dashboard")}>
          Go to cached dashboard
        </Button>
      </div>
    </div>
  );
}
