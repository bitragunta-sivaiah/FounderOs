"use client";
import { useEffect } from "react";
import { toast } from "sonner";
import { useOnlineStatus } from "./use-online-status";
import { useSync } from "./use-sync";
import { useOfflineQueue } from "./use-offline-queue";

const PERIODIC_SYNC_MS = 60_000;

/**
 * Wires "back online" + a periodic timer to actually replay the pending
 * queue, and toasts a summary. Mount this once near the app root
 * (SyncProvider does this) rather than per-page.
 */
export function useBackgroundSync() {
  const { isOnline } = useOnlineStatus();
  const { syncNow, isSyncing } = useSync();
  const { pendingCount, refresh } = useOfflineQueue();

  useEffect(() => {
    if (!isOnline) return;
    let cancelled = false;

    async function run() {
      const before = pendingCount;
      if (before === 0) return;
      const result = await syncNow();
      if (cancelled || !result) return;
      await refresh();
      if (result.synced > 0) toast.success(`Synced ${result.synced} change${result.synced === 1 ? "" : "s"}`);
      if (result.conflicts > 0) toast.info(`${result.conflicts} conflict${result.conflicts === 1 ? "" : "s"} resolved automatically`);
      if (result.failed > 0) toast.error(`${result.failed} change${result.failed === 1 ? "" : "s"} could not be synced`);
    }

    run();
    const interval = setInterval(run, PERIODIC_SYNC_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
    // Deliberately re-runs when connectivity flips or the queue size changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  return { isSyncing, pendingCount };
}
