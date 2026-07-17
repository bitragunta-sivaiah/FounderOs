"use client";
import { useCallback, useEffect, useState } from "react";
import { getPendingSyncQueue } from "@/lib/indexeddb/db";
import { PendingSyncRecord } from "@/lib/indexeddb/types";
import { forceSyncNow } from "@/lib/offline/offline-fetch";

/** Exposes the current queue of not-yet-synced writes (POST/PUT/PATCH/DELETE). */
export function useOfflineQueue() {
  const [queue, setQueue] = useState<PendingSyncRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    setQueue(await getPendingSyncQueue());
    setLoading(false);
  }, []);

  useEffect(() => {
    // Initial load from IndexedDB, an external async store.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const retryAll = useCallback(async () => {
    const result = await forceSyncNow();
    await refresh();
    return result;
  }, [refresh]);

  return { queue, pendingCount: queue.length, loading, refresh, retryAll };
}
