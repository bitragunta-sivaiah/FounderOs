"use client";
import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { forceSyncNow } from "@/lib/offline/offline-fetch";
import { ENTITY_STORES } from "@/lib/indexeddb/types";

/** Imperative "sync now" primitive. Invalidates React Query caches for every entity afterwards so screens reflect reconciled data. */
export function useSync() {
  const [isSyncing, setIsSyncing] = useState(false);
  const queryClient = useQueryClient();

  const syncNow = useCallback(async () => {
    setIsSyncing(true);
    try {
      const result = await forceSyncNow();
      await Promise.all(ENTITY_STORES.map((store) => queryClient.invalidateQueries({ queryKey: [store] })));
      return result;
    } finally {
      setIsSyncing(false);
    }
  }, [queryClient]);

  return { isSyncing, syncNow };
}
