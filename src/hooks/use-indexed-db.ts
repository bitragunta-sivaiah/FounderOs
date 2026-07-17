"use client";
import { useCallback, useEffect, useState } from "react";
import {
  estimateStorageUsage,
  clearAllEntityStores,
  clearPendingSync,
  exportAllOfflineData,
  importOfflineData,
  getSetting,
} from "@/lib/indexeddb/db";

/** Storage stats + housekeeping actions for the Settings page. Not needed for normal CRUD — hooks like useTasks already get offline support via apiFetch. */
export function useIndexedDB() {
  const [usage, setUsage] = useState<{ usage: number; quota: number } | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [est, synced] = await Promise.all([estimateStorageUsage(), getSetting<string>("lastSyncedAt")]);
    setUsage(est);
    setLastSyncedAt(synced ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    // Initial load from IndexedDB, an external async store.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const clearCache = useCallback(async () => {
    await clearAllEntityStores();
    await refresh();
  }, [refresh]);

  const clearQueue = useCallback(async () => {
    await clearPendingSync();
    await refresh();
  }, [refresh]);

  const exportData = useCallback(async () => exportAllOfflineData(), []);
  const importData = useCallback(
    async (payload: Parameters<typeof importOfflineData>[0]) => {
      await importOfflineData(payload);
      await refresh();
    },
    [refresh]
  );

  return { usage, lastSyncedAt, loading, refresh, clearCache, clearQueue, exportData, importData };
}
