import { ENTITY_STORES } from "@/lib/indexeddb/types";
import type { EntityStoreName } from "@/lib/indexeddb/types";
import {
  getAllRecords,
  putRecord,
  replaceAllRecords,
  deleteRecord,
  enqueuePendingSync,
} from "@/lib/indexeddb/db";
import { processPendingSync } from "@/lib/sync/sync-engine";
import { isOnlineNow } from "@/lib/network/network-status";

/** /api/tasks, /api/tasks/123, /api/tasks?status=x -> "tasks" (or null for non-entity routes like auth/export) */
function storeNameFromUrl(url: string): EntityStoreName | null {
  const match = url.match(/\/api\/([^/?]+)/);
  const candidate = match?.[1];
  return (ENTITY_STORES as string[]).includes(candidate ?? "") ? (candidate as EntityStoreName) : null;
}

function idFromUrl(url: string): string | null {
  const match = url.match(/\/api\/[^/]+\/([^/?]+)/);
  return match?.[1] ?? null;
}

async function rawRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "Request failed");
  return json.data as T;
}

/**
 * Offline-aware replacement for the original `apiFetch`. Same signature, so
 * every existing hook (useTasks, useHabits, useGoals, useNotes, useJournal)
 * gets offline support for free without touching their business logic.
 *
 * GET      -> network first, falls back to the local IndexedDB mirror.
 * mutation -> writes to IndexedDB immediately (instant UI), queues the real
 *             request, and replays it in the background once online.
 */
export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const method = (options?.method || "GET").toUpperCase();
  const store = storeNameFromUrl(url);

  if (method === "GET") {
    if (!store) return rawRequest<T>(url, options); // auth/export/analytics: never cached offline
    try {
      const data = await rawRequest<T>(url, options);
      if (Array.isArray(data)) await replaceAllRecords(store, data as Record<string, unknown>[]);
      return data;
    } catch (err) {
      const cached = await getAllRecords(store);
      if (cached.length > 0 || !isOnlineNow()) return cached as unknown as T;
      throw err;
    }
  }

  // Mutations (POST/PUT/PATCH/DELETE)
  if (!store) return rawRequest<T>(url, options); // never queue auth/sensitive endpoints

  const body = options?.body ? (JSON.parse(options.body as string) as Record<string, unknown>) : {};

  if (isOnlineNow()) {
    try {
      const data = await rawRequest<T>(url, options);
      await applyServerMutationLocally(store, method, url, data as Record<string, unknown> | null);
      return data;
    } catch {
      // Looked online but the request still failed (flaky connection) — fall through to queueing.
    }
  }

  return queueOfflineMutation<T>(store, method, url, body);
}

async function applyServerMutationLocally(
  store: EntityStoreName,
  method: string,
  url: string,
  data: Record<string, unknown> | null
): Promise<void> {
  if (method === "DELETE") {
    const id = idFromUrl(url);
    if (id) await deleteRecord(store, id);
    return;
  }
  if (data && typeof data === "object") await putRecord(store, data);
}

async function queueOfflineMutation<T>(
  store: EntityStoreName,
  method: string,
  url: string,
  body: Record<string, unknown>
): Promise<T> {
  const now = Date.now();

  if (method === "DELETE") {
    const id = idFromUrl(url) ?? String(now);
    await deleteRecord(store, id);
    await enqueuePendingSync({
      id: crypto.randomUUID(),
      store,
      method: "DELETE",
      url,
      body: null,
      tempId: null,
      createdAt: now,
      retries: 0,
    });
    return { _id: id, _optimistic: true, _deleted: true } as unknown as T;
  }

  if (method === "POST") {
    const tempId = `temp-${crypto.randomUUID()}`;
    const optimisticRecord = { ...body, _id: tempId, createdAt: new Date(now).toISOString(), _optimistic: true };
    await putRecord(store, optimisticRecord);
    await enqueuePendingSync({
      id: crypto.randomUUID(),
      store,
      method: "POST",
      url,
      body,
      tempId,
      createdAt: now,
      retries: 0,
    });
    return optimisticRecord as unknown as T;
  }

  // PUT / PATCH
  const id = idFromUrl(url);
  const optimisticRecord = { ...body, _id: id, updatedAt: new Date(now).toISOString(), _optimistic: true };
  if (id) await putRecord(store, optimisticRecord);
  await enqueuePendingSync({
    id: crypto.randomUUID(),
    store,
    method: method as "PUT" | "PATCH",
    url,
    body,
    tempId: null,
    createdAt: now,
    retries: 0,
  });
  return optimisticRecord as unknown as T;
}

/** Manually trigger a sync pass (used by "Force Sync" button and the background sync hook). */
export async function forceSyncNow() {
  return processPendingSync();
}
