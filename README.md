# FounderOS

Minimal, premium productivity dashboard — habits, goals, tasks, journal, notes, analytics.

## Setup

```bash
npm install
```

`.env.local` is already filled with the values you gave me. **Rotate the Google OAuth secret and AUTH_SECRET before deploying anywhere real** — they were pasted in plaintext chat.

Make sure MongoDB is running locally (`mongodb://localhost:27017/founder`), e.g.:
```bash
mongod --dbpath ./data
# or
docker run -d -p 27017:27017 mongo
```

## Run

```bash
npm run dev
```
Visit http://localhost:3000 → redirects to /login. Sign up with email/password or Google.

## What's real vs simplified
- Real: auth (Google + credentials), all CRUD APIs, MongoDB models, streak calculation, milestone→goal progress automation, kanban with status-move, analytics charts, data export, dark/light/system theme, loading/empty/error states, confirm dialogs, toasts.
- Simplified vs the original spec: no drag-and-drop kanban (uses menu-based move), no file attachment upload UI (schema supports it), no rich-text/image embed editor in Journal (plain text + image URL array in schema), no calendar-view for tasks (kanban + list only).

## Structure
- `src/models` — Mongoose schemas (User, Habit, HabitLog, Goal, Milestone, Task, Journal, Note, Category)
- `src/app/api` — REST route handlers, all auth-gated, zod-validated, consistent `{success,data,error}` shape
- `src/app/(dashboard)` — pages behind middleware auth guard
- `src/hooks` — TanStack Query hooks per resource
- `src/components/ui` — shadcn-style primitives (button, card, dialog, select, etc.)
