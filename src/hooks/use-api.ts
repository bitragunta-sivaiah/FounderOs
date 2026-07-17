// Offline-first: apiFetch now transparently caches GETs in IndexedDB and
// queues mutations when the network is unavailable. Every hook that already
// imports { apiFetch } from "./use-api" (useTasks, useHabits, useGoals,
// useNotes, useJournal) gets this for free — no business logic changed.
// See src/lib/offline/offline-fetch.ts and docs/OFFLINE_ARCHITECTURE.md.
export { apiFetch } from "@/lib/offline/offline-fetch";
