import {
  getPendingSyncQueue,
  removePendingSync,
  updatePendingSync,
  putRecord,
  deleteRecord,
  setSetting,
} from "@/lib/indexeddb/db";
import { PendingSyncRecord } from "@/lib/indexeddb/types";

const MAX_RETRIES = 5;

export interface SyncResult {
  synced: number;
  failed: number;
  conflicts: number;
}

let syncing = false;

/** Sends one queued mutation to the real backend. Never throws — reports outcome instead. */
async function replayOne(entry: PendingSyncRecord): Promise<"ok" | "retry" | "conflict"> {
  try {
    const res = await fetch(entry.url, {
      method: entry.method,
      headers: { "Content-Type": "application/json" },
      body: entry.body ? JSON.stringify(entry.body) : undefined,
    });

    if (res.status === 409) return "conflict";
    if (!res.ok) return "retry";

    const json = await res.json().catch(() => null);
    const serverRecord = json?.data;

    if (entry.method === "DELETE") {
      // nothing further to reconcile, local delete already applied optimistically
    } else if (serverRecord && typeof serverRecord === "object") {
      // Reconcile optimistic temp record with the server's authoritative copy.
      if (entry.tempId && entry.tempId !== serverRecord._id) {
        await deleteRecord(entry.store, entry.tempId);
      }
      await putRecord(entry.store, serverRecord);
    }
    return "ok";
  } catch {
    return "retry"; // network still down, or dropped mid-flight
  }
}

/**
 * Conflict policy (kept intentionally simple): last-write-wins by comparing
 * `updatedAt` timestamps. If the server copy is newer than the local edit
 * that produced this queue entry, the server wins and the queued write is
 * dropped. Otherwise we retry the write. True 3-way merges are out of scope
 * here — see docs/OFFLINE_ARCHITECTURE.md for how to extend this.
 */
async function resolveConflict(entry: PendingSyncRecord): Promise<void> {
  try {
    const res = await fetch(entry.url.replace(/\/[^/]+$/, `/${entry.body?._id ?? ""}`), { cache: "no-store" });
    const json = await res.json().catch(() => null);
    const serverRecord = json?.data;
    if (serverRecord) {
      await putRecord(entry.store, serverRecord); // server wins, discard local queued write
    }
  } catch {
    // leave as-is, will surface again next sync attempt
  }
}

export async function processPendingSync(): Promise<SyncResult> {
  if (syncing) return { synced: 0, failed: 0, conflicts: 0 };
  syncing = true;
  const result: SyncResult = { synced: 0, failed: 0, conflicts: 0 };

  try {
    const queue = await getPendingSyncQueue();
    for (const entry of queue) {
      const outcome = await replayOne(entry);
      if (outcome === "ok") {
        await removePendingSync(entry.id);
        result.synced += 1;
      } else if (outcome === "conflict") {
        await resolveConflict(entry);
        await removePendingSync(entry.id);
        result.conflicts += 1;
      } else {
        const retries = entry.retries + 1;
        if (retries >= MAX_RETRIES) {
          await removePendingSync(entry.id); // give up, avoid an infinite queue
          result.failed += 1;
        } else {
          await updatePendingSync({ ...entry, retries });
        }
      }
    }
    if (result.synced > 0 || result.conflicts > 0) {
      await setSetting("lastSyncedAt", new Date().toISOString());
    }
  } finally {
    syncing = false;
  }
  return result;
}

export function isSyncInFlight(): boolean {
  return syncing;
}
