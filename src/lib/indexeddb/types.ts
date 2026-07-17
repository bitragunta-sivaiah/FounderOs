import { DBSchema } from "idb";

/** Entity stores that mirror server-backed collections. Keep in sync with API routes under /api/<store>. */
export type EntityStoreName = "tasks" | "habits" | "goals" | "notes" | "journal";

export interface PendingSyncRecord {
  id: string; // uuid, primary key
  store: EntityStoreName;
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  url: string;
  body: Record<string, unknown> | null;
  tempId: string | null; // set for optimistic creates, so we can reconcile once server responds
  createdAt: number;
  retries: number;
  lastError?: string;
}

export interface SettingsRecord {
  key: string; // primary key, e.g. "lastSyncedAt", "installPromptDismissed"
  value: unknown;
}

export interface CacheMetaRecord {
  key: string; // primary key, e.g. request URL
  updatedAt: number;
}

export interface FounderOSDB extends DBSchema {
  tasks: { key: string; value: Record<string, unknown> };
  habits: { key: string; value: Record<string, unknown> };
  goals: { key: string; value: Record<string, unknown> };
  notes: { key: string; value: Record<string, unknown> };
  journal: { key: string; value: Record<string, unknown> };
  pendingSync: {
    key: string;
    value: PendingSyncRecord;
    indexes: { "by-createdAt": number };
  };
  settings: { key: string; value: SettingsRecord };
  cache: { key: string; value: CacheMetaRecord };
}

export const ENTITY_STORES: EntityStoreName[] = ["tasks", "habits", "goals", "notes", "journal"];
