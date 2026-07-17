# Offline-First PWA — Architecture

FounderOS now works fully offline and installs as a PWA. This doc explains how, and where to look when extending it.

## What changed vs. what didn't

- **No UI redesign.** No existing page markup, styles, or business logic was touched, except:
  - `src/hooks/use-api.ts` now re-exports an offline-aware `apiFetch` (1-line change) — every hook built on it (`useTasks`, `useHabits`, `useGoals`, `useNotes`, `useJournal`) gets offline support for free.
  - `src/components/providers.tsx` gained one wrapper (`OfflineProvider`) inside the existing provider tree.
  - `src/app/layout.tsx` gained manifest/meta tags only.
  - `src/app/(dashboard)/settings/page.tsx` gained one new card (`OfflineDataSection`).
- Everything else is new, additive files.

## Folder map

```
src/lib/indexeddb/   idb wrapper: db.ts (CRUD), types.ts (schema)
src/lib/network/     online/offline + connection-quality detection
src/lib/sync/         sync-engine.ts — replays the pending queue, resolves conflicts
src/lib/offline/      offline-fetch.ts — the drop-in apiFetch replacement
src/lib/pwa/          register-sw.ts — service worker + install-prompt lifecycle
src/hooks/            useOnlineStatus, useNetworkQuality, useIndexedDB,
                      useOfflineQueue, useSync, useBackgroundSync
src/providers/        NetworkProvider, SyncProvider, PWAProvider, OfflineProvider (composes all three)
src/components/pwa/   NetworkBanner, InstallPrompt, UpdateAvailable, OfflineDataSection
src/app/offline/      Offline fallback page (precached by the service worker)
public/sw.js          The service worker itself (vanilla JS, no external CDN import)
public/manifest.json  Web app manifest
```

## How offline writes work

`apiFetch(url, options)` (in `src/lib/offline/offline-fetch.ts`) keeps the exact same signature the app already used, so no hook call sites changed.

- **GET** to `/api/<entity>`: tries the network, and on success mirrors the array response into the matching IndexedDB store (`replaceAllRecords`). On failure, serves whatever is cached locally.
- **POST/PUT/PATCH/DELETE** to `/api/<entity>`:
  - If online and the request succeeds: applies the server's response to IndexedDB and returns it — same as before, just with a local mirror kept in sync.
  - If offline (or the request fails despite `navigator.onLine`): writes an **optimistic record** into IndexedDB immediately (marked `_optimistic: true`, with a `temp-<uuid>` id for creates) and enqueues the real request in the `pendingSync` store. The UI never waits on the network.

Non-entity routes (`/api/auth/*`, `/api/export`, `/api/analytics`) are passed straight through — never cached, never queued.

## How sync works

`src/lib/sync/sync-engine.ts` → `processPendingSync()`:

1. Reads every row in `pendingSync`, oldest first.
2. Replays each request against the real API.
3. On success: removes it from the queue, and if it was an optimistic create, deletes the temporary `temp-<uuid>` record and stores the server's real record in its place.
4. On a `409` conflict: server wins (last-write-wins by re-fetching the current server record and overwriting the local copy) — the simplification is intentional, see "Conflict resolution" below.
5. On any other failure (still offline, 5xx, etc.): increments a retry counter and leaves it queued, up to 5 attempts, after which it's dropped rather than retried forever.

This runs automatically via `useBackgroundSync()` (mounted once, inside `SyncProvider`) whenever the app detects it came back online, and again every 60 seconds as a safety net for long-lived tabs. It also runs on demand from Settings → "Force sync".

## Conflict resolution

The prompt asked for: keep local if newer, merge if server is newer, ask the user if impossible. What's implemented is the simplest correct subset of that: a `409` from the API is treated as "server has changed since we last read it," and the server's copy wins outright. There's no field-level merge and no "ask the user" UI yet.

To extend this properly:
- Have the API return `409` (instead of silently overwriting) when an `updatedAt` sent by the client doesn't match the current server value.
- In `resolveConflict()` in `sync-engine.ts`, instead of always taking the server copy, diff field-by-field and only overwrite fields the user didn't touch locally, or push both versions into a `conflicts` IndexedDB store and surface a small "resolve conflicts" UI (a good candidate for a follow-up).

## Caching strategy (service worker)

`public/sw.js` is hand-written (no Workbox/CDN dependency, so it doesn't rely on the network it's supposed to work around):

- **Cache-first** — `/_next/static/*`, `/icons/*`, fonts, and other fingerprinted static assets.
- **Network-first, falling back to `/offline`** — page navigations.
- **Network-first, cache fallback** — `GET /api/*` requests (the actual offline data for these routes lives in IndexedDB via `offline-fetch.ts`; the SW cache is a secondary safety net for the raw HTTP response).
- **Stale-while-revalidate** — everything else.
- **Never touched** — anything matching `/api/auth`, or URLs containing `session`, `token`, or `password`. These always hit the network directly; the service worker doesn't intercept them at all.

Cache buckets are versioned with `CACHE_VERSION` at the top of `sw.js`. Bump that string on any deploy that changes what should be cached — the `activate` handler deletes every `founderos-*` cache that doesn't match the new version.

## Hooks reference

| Hook | Purpose |
|---|---|
| `useOnlineStatus()` | `{ isOnline, wasOffline }` from `online`/`offline` browser events |
| `useNetworkQuality()` | `"offline" \| "slow" \| "fast"` from the Network Information API where available |
| `useIndexedDB()` | Storage estimate, last-synced time, clear/export/import for the Settings page |
| `useOfflineQueue()` | The current `pendingSync` queue + `retryAll()` |
| `useSync()` | Imperative `syncNow()` that also invalidates React Query caches afterwards |
| `useBackgroundSync()` | Wires reconnect + a 60s interval to `syncNow()`, toasts a summary |

## Providers

`OfflineProvider` (mounted once, inside the existing `Providers` tree in `src/components/providers.tsx`) composes:

```
NetworkProvider   → renders the online/offline banner, exposes { isOnline, quality }
  SyncProvider    → runs useBackgroundSync(), exposes { isSyncing, pendingCount, syncNow }
    PWAProvider   → registers the service worker, renders the update toast + install card
```

## Install prompt & updates

- `InstallPrompt` listens for `beforeinstallprompt`, shows a small card (Install / Later / a dismiss-forever ✕). "Later" asks again next session; the ✕ persists `installPromptDismissed` in the `settings` IndexedDB store so it never reappears.
- `UpdateAvailable` registers `/sw.js` and shows a toast when a new service worker is waiting; clicking "Update now" posts `SKIP_WAITING` to it and reloads once it activates.

## Settings → Offline & Sync

Added to the existing Settings page: storage used (via `navigator.storage.estimate()`), pending-change count, last-synced time, and buttons for Force sync, Export offline data (downloads a JSON snapshot of every local store), Import backup (restores a previously exported JSON file), and Clear offline data.

## Known limitations / follow-ups

- Conflict resolution is last-write-wins, not a real merge (see above).
- The API routes don't yet return `409` on conflicting writes — until that's added, the "conflict" path in the sync engine will rarely trigger; failures instead fall into ordinary retry.
- Icons in `public/icons/` are generated placeholders (a plain "F" mark) — swap them for real brand assets before shipping.
- No dedicated background-sync via the Periodic Background Sync / Web Background Sync API (limited browser support); the interval-based approach in `useBackgroundSync` is the portable fallback.

## Testing checklists

**Offline**
- [ ] Load the app once online, then go offline (DevTools → Network → Offline) and reload — dashboard still renders from cache.
- [ ] Create/edit/delete a task, habit, goal, note, and journal entry while offline — each appears instantly and is marked pending in Settings.
- [ ] Navigate to an uncached route while offline with no service worker cache yet — see the `/offline` page, not a browser error.
- [ ] Go back online — pending count drops to 0 within ~60s (or immediately via "Force sync"), and a "Synced N changes" toast appears.

**PWA install**
- [ ] Chrome desktop/Android shows the install icon in the address bar; `InstallPrompt` card appears once per session until dismissed permanently.
- [ ] Installed app opens in standalone mode (no browser chrome), uses the manifest's `start_url`.
- [ ] Right-click the taskbar/dock icon (where supported) shows the manifest shortcuts (New Task, Habits, Journal, Notes).

**Sync**
- [ ] Two tabs open, edit the same record offline in both, reconnect — no data loss (one wins per the last-write-wins policy; verify no crash).
- [ ] Kill the network mid-request (throttle to offline while a save is in flight) — the mutation ends up queued, not lost.

**Cache**
- [ ] Static assets (JS/CSS/fonts) load instantly on repeat visits (cache-first, check Network tab shows "(ServiceWorker)").
- [ ] Deploy a new build, bump `CACHE_VERSION` in `sw.js` — old caches are removed on activate (check Application → Cache Storage).

**Mobile / Desktop**
- [ ] Add to Home Screen on iOS Safari (manual, no `beforeinstallprompt` support there) — apple-touch-icon and status bar style apply.
- [ ] Resize to narrow mobile widths — banner, offline page, and install card remain usable (they're built mobile-first).

**Lighthouse**
- [ ] Run Lighthouse → PWA category. Manifest, service worker, and offline start_url should all pass. Icons are placeholders — swap before the "maskable icon" / branding checks matter for a real launch.

## Deploying / updating the cache

1. Ship your change as normal (`next build`).
2. Bump `CACHE_VERSION` in `public/sw.js` if you changed anything the service worker caches (static assets, the offline page, the precache list).
3. Users on an old tab get the "New version available" toast automatically next time the browser checks for an update (on navigation, or hourly per `register-sw.ts`); clicking "Update now" activates it immediately.
