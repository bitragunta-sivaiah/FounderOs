import { openDB, IDBPDatabase } from "idb";
import { FounderOSDB, EntityStoreName, PendingSyncRecord, ENTITY_STORES } from "./types";

const DB_NAME = "founderos-offline";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<FounderOSDB>> | null = null;

/** Lazily opens (and upgrades) the shared IndexedDB instance. Safe to call from anywhere client-side. */
export function getDB(): Promise<IDBPDatabase<FounderOSDB>> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("IndexedDB unavailable during SSR"));
  }
  if (!dbPromise) {
    dbPromise = openDB<FounderOSDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        for (const store of ENTITY_STORES) {
          if (!db.objectStoreNames.contains(store)) {
            db.createObjectStore(store, { keyPath: "_id" });
          }
        }
        if (!db.objectStoreNames.contains("pendingSync")) {
          const ps = db.createObjectStore("pendingSync", { keyPath: "id" });
          ps.createIndex("by-createdAt", "createdAt");
        }
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings", { keyPath: "key" });
        }
        if (!db.objectStoreNames.contains("cache")) {
          db.createObjectStore("cache", { keyPath: "key" });
        }
      },
      blocked() {
        console.warn("[offline-db] upgrade blocked by another open tab");
      },
      blocking() {
        console.warn("[offline-db] this tab is blocking a newer version, closing");
      },
    });
  }
  return dbPromise;
}

/* ---------------------------- Entity records ---------------------------- */

export async function getAllRecords<T = Record<string, unknown>>(store: EntityStoreName): Promise<T[]> {
  const db = await getDB();
  return (await db.getAll(store)) as unknown as T[];
}

export async function getRecord<T = Record<string, unknown>>(store: EntityStoreName, id: string): Promise<T | undefined> {
  const db = await getDB();
  return (await db.get(store, id)) as unknown as T | undefined;
}

export async function putRecord(store: EntityStoreName, record: Record<string, unknown>): Promise<void> {
  if (!record || typeof record._id !== "string") return; // require a stable id
  const db = await getDB();
  await db.put(store, record);
}

export async function putRecords(store: EntityStoreName, records: Record<string, unknown>[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(store, "readwrite");
  await Promise.all(records.filter((r) => typeof r._id === "string").map((r) => tx.store.put(r)));
  await tx.done;
}

/** Replaces the entire local cache for a collection with a fresh server snapshot. */
export async function replaceAllRecords(store: EntityStoreName, records: Record<string, unknown>[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(store, "readwrite");
  await tx.store.clear();
  await Promise.all(records.filter((r) => typeof r._id === "string").map((r) => tx.store.put(r)));
  await tx.done;
}

export async function deleteRecord(store: EntityStoreName, id: string): Promise<void> {
  const db = await getDB();
  await db.delete(store, id);
}

export async function clearStore(store: EntityStoreName): Promise<void> {
  const db = await getDB();
  await db.clear(store);
}

export async function clearAllEntityStores(): Promise<void> {
  await Promise.all(ENTITY_STORES.map((s) => clearStore(s)));
}

/* ----------------------------- Pending sync ------------------------------ */

export async function enqueuePendingSync(record: PendingSyncRecord): Promise<void> {
  const db = await getDB();
  await db.put("pendingSync", record);
}

export async function getPendingSyncQueue(): Promise<PendingSyncRecord[]> {
  const db = await getDB();
  return db.getAllFromIndex("pendingSync", "by-createdAt");
}

export async function removePendingSync(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("pendingSync", id);
}

export async function updatePendingSync(record: PendingSyncRecord): Promise<void> {
  const db = await getDB();
  await db.put("pendingSync", record);
}

export async function clearPendingSync(): Promise<void> {
  const db = await getDB();
  await db.clear("pendingSync");
}

/* -------------------------------- Settings -------------------------------- */

export async function getSetting<T = unknown>(key: string): Promise<T | undefined> {
  const db = await getDB();
  const row = await db.get("settings", key);
  return row?.value as T | undefined;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  const db = await getDB();
  await db.put("settings", { key, value });
}

/* ---------------------------- Storage estimate ---------------------------- */

export async function estimateStorageUsage(): Promise<{ usage: number; quota: number } | null> {
  if (typeof navigator === "undefined" || !navigator.storage?.estimate) return null;
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  return { usage, quota };
}

/* ------------------------------- Export/Import ------------------------------ */

export async function exportAllOfflineData(): Promise<Record<string, unknown>> {
  const entities: Record<string, unknown[]> = {};
  for (const store of ENTITY_STORES) {
    entities[store] = await getAllRecords(store);
  }
  return { exportedAt: new Date().toISOString(), entities };
}

export async function importOfflineData(payload: { entities?: Record<string, Record<string, unknown>[]> }): Promise<void> {
  if (!payload?.entities) return;
  for (const store of ENTITY_STORES) {
    const records = payload.entities[store];
    if (Array.isArray(records)) {
      await putRecords(store, records);
    }
  }
}
