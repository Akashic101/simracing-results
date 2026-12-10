# Syndicate Motorsport Hub

Syndicate Motorsport's website and data: results from our Assetto Corsa servers, driver profiles with ELO, licences and achievements, Discord and Steam sign-in, the race calendar from Discord, and the yearly Wrapped.

The results part collects every session result from our Assetto Corsa Server Manager servers, stores it in Supabase and shows it on the SvelteKit website.

```
AC Server Manager (several servers)  ──scraper──▶  Supabase (Postgres)  ──▶  SvelteKit website
  /results?page=N                   (hourly,       sessions, results,        sessions, drivers,
  /results/download/<file>.json      GitHub Action) laps, events, …           tracks, servers
```

## How it works

- **Servers** are rows in `public.servers` (seeded in the first migration). To add a server, insert a row; set `enabled = false` to stop scraping and hide it.
- **Scraper** (`scraper/`, TypeScript): reads each enabled server's results list, newest first, and stops after two pages that contain only sessions it already has (`--full` walks every page). New files are downloaded, parsed and imported in one transaction per file.
- **Same file on two servers**: files are fingerprinted (SHA-256). A byte-identical copy is stored only as a session row pointing at the original (`duplicate_of`); its laps and results aren't stored twice. Sessions are identified by server + file name, so different sessions with the same file name on different servers are kept apart.
- **File format differences** (Version 0, 5 and 7) are handled in `scraper/parse.ts`: `null` arrays, `999999999`/`0` "no lap" values, penalties in nanoseconds, version-0 timestamps that are not Unix times, repeated car IDs, drivers listed twice in a result, weather only from Version 7.
- **Track names, years and layouts** are inferred from folder names (`scraper/tracks.ts`, e.g. `albi1967` → Albi, 1967; `nurburgring1967 / sudschleife` → Nürburgring, 1967, Südschleife) and stored in `public.track_info`. To correct one, edit the row in the Supabase table editor and set `source` to `manual`; the scraper never overwrites manual rows. `npm run scrape -- --tracks-only` re-runs the inference without scraping.
- **Statistics** (`lap_records`, `driver_stats`, `track_stats`) are materialized views, refreshed at the end of every scrape.
- **Website** reads with the public anon/publishable key. Row level security allows reading only; only the scraper (database connection string) can write.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill in the values from the Supabase dashboard.
3. Create the tables in your Supabase project: `npm run db:push`
4. Import everything: `npm run scrape` (the first run imports all sessions, about 1–3 minutes plus download time)
5. Start the website: `npm run dev`

## Scheduled scraping

`.github/workflows/scrape.yml` runs the scraper every hour. Add the `DATABASE_URL` repository secret (Settings → Secrets and variables → Actions) with the **Session pooler** connection string. You can also start it manually from the Actions tab, optionally with a full walk of all pages.

## Commands

| Command                                        | What it does                                                                    |
| ---------------------------------------------- | ------------------------------------------------------------------------------- |
| `npm run scrape`                               | Import new sessions from all enabled servers                                    |
| `npm run scrape -- --server server-1`          | Only one server (repeatable)                                                    |
| `npm run scrape -- --full`                     | Walk every list page instead of stopping at known sessions                      |
| `npm run scrape -- --reimport`                 | Delete all imported sessions and import everything again (after parser changes) |
| `npm run scrape -- --cache-dir .cache/results` | Keep downloaded files on disk and reuse them                                    |
| `npm run dev`                                  | Website dev server                                                              |
| `npm run check` / `npm test`                   | Type checks / unit tests                                                        |
| `npm run db:local`                             | Local Supabase in Docker (then `supabase db reset` applies migrations)          |
| `npm run db:types`                             | Regenerate `src/lib/database.types.ts` from the local database                  |
| `npm run db:push`                              | Apply new migrations to the Supabase project in `DATABASE_URL`                  |

## Deploying the website

The app uses `@sveltejs/adapter-auto`, which works on Vercel, Netlify and Cloudflare without configuration. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` as environment variables there.
