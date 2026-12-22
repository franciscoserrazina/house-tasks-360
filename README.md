# Casa

A house app for two: house tasks by room, shopping list and pantry. Phone first, installed from the browser.

Phase 1 covers **House** (rooms, tasks, chores, history) and **Shop** (list, pantry). Calendar, Cook and push reminders come next. Reminder settings can already be set on each task; notifications come with phase 3.

Built with SvelteKit on Cloudflare Workers, with a D1 (SQLite) database.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:5173. Locally there's no login: you're `you@dev.local`, and the welcome screen has a button to switch to a second person so you can try "take turns".

The local database lives in `.cloudflare/state`. Delete that folder to start fresh.

```bash
npm test        # schedule logic
npm run check   # types
```

## Database

`migrations/*.sql` run automatically on the first request after a deploy, in name order, each one in a transaction. To change the schema, add a new numbered file; never edit one that has already run.

- `0001_schema.sql`: tables
- `0002_seed.sql`: the house layout (3 floors, 6 rooms), the starter tasks, aisles and a starter item catalogue. All of it can be edited in the app.
- `0003_task_starts_on.sql`: when each task's current schedule started

## Deploy from the browser

In the Cloudflare dashboard: Workers & Pages → Create application → import this repo.

| Setting | Value |
| --- | --- |
| Worker name | `casa` (must match `cloudflare.config.ts`) |
| Build command | `npm run build` |
| Deploy command | `npx cf deploy --prebuilt` |

Turn on Access (step 2 below), add `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` as **build** variables, then run the build again. Every push to `main` deploys.

## Deploy from a terminal

1. Log in and deploy:

   ```bash
   npx cf auth login
   npm run build
   npx cf deploy
   ```

   The D1 database `casa` is created on the first deploy if it doesn't exist. If your setup doesn't create it, run `npx cf d1 create casa` and put its id in `cloudflare.config.ts` (`bindings.d1({ name: 'casa', id: '…' })`).

2. Protect it with **Cloudflare Access** (free for up to 50 users):
   - Zero Trust → Access → Applications → Add → Self-hosted.
   - Domain: the app's address (the `*.workers.dev` one, or a custom domain).
   - Policy: Allow, rule "Emails", both of your emails.
   - From the application's overview, copy the **Application Audience (AUD) tag**. Your **team domain** is under Zero Trust → Settings (e.g. `yourteam.cloudflareaccess.com`).

3. Copy `.env.example` to `.env`, fill in both values (`ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`), then build and deploy again. `.env` is ignored by git, so they stay out of the repo.

   Until both are set, the deployed app answers every request with 403. It checks the Access token itself, so it can't be reached around Access.

4. On each phone, open the address, sign in with the emailed code, pick your name and colour, then:
   - iPhone: Safari → Share → Add to Home Screen.
   - Android: Chrome → menu → Install app.

## How tasks repeat

| Repeat | Due | Good for |
| --- | --- | --- |
| After done | N days after it was last done | cleaning |
| Weekdays | on the chosen days | bin days |
| Monthly | on a day of the month | bills |

A task set to repeat after done starts when you first tick it. Until then it shows as "not started" and isn't counted as due. Each task also has who does it (either of you, one of you, or taking turns), a reminder (off, on the day, or N days before, at a time), snooze and pause.

A room's bar shows its most overdue task.

## Pantry

- Ticking items on the list, then **Finish**, adds them to the pantry.
- Count items (eggs, tins) go back on the list when they reach their minimum; set the minimum on the item.
- Full / low / out items (oil, rice) go back on the list when marked low or out.
