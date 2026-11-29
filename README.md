# Discipline OS — Phase 1 prototype

The study app that doesn't believe you. Built for Anushree, 2026-11-28.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build && npm run preview
```

## What is real in this build

- **Goal → roadmap generation** for DSA, AI engineering, math & statistics, deep reading, communication, and a generic shape for anything else.
- **Daily plan of three missions** derived from the roadmap, due revisions and available time.
- **The Gate** — the only way a mission ends. Quizzes are generated from the curriculum definitions; coding missions actually execute submitted JavaScript against hidden test cases in a sandboxed `Function` with a timeout; teach-backs are graded on causal reasoning, specificity and example; project missions require an artifact plus an explanation.
- **Focus Room** with elapsed focus vs distraction time, tab-blur interruption counting, random accountability check-ins, and a suspicion flag for implausible session lengths.
- **Evidence vault**, append-only proofs.
- **Evening tribunal** with the three accountability actions, the deload rule and the no-sleep-penalty rule.
- **Spaced repetition** intervals set by mastery (2 / 7 / 15 / 30 days).
- **Pattern detection** from dated evidence, not vibes.
- **Analytics**, knowledge constellation, Citadel (verified missions = floors, failures = cracks).
- **PWA** — installable on Android and iOS home screens, offline via a service worker.
- **Accounts and cross-device sync** through a GitHub account (private gist), last-write-wins.

## Accounts and sync

Sign in from **Settings → Account & sync** and the record follows the account instead of the
browser — same streak, same Citadel, same evidence vault on every device. Two ways to do it.

### Email and password (Supabase)

The default. One row per account in Postgres, readable and writable only by its owner.

1. Create a project at [supabase.com](https://supabase.com/dashboard).
2. Run `supabase/schema.sql` in the SQL editor — it creates `public.records` and the
   row-level-security policies that keep every row private.
3. Point the app at the project. Either copy `public/supabase.json.example` to
   `public/supabase.json` and fill in the project URL and **anon** key (Settings → API), or set
   `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` at build time. The anon key is public by
   design; the RLS policies are what protect the data, so .gitignore-free committing is fine.
4. Optional, in Authentication → Providers → Email: switch **Confirm email** on for a verified
   sign-up (the app shows "open the link we emailed you" and handles the redirect), and set the
   **Site URL** to the deployed address so confirmation and reset links come back to the app.

What the app does with it:

- Sign up, sign in, sign out, "forgot your password" and the reset-link screen are all in
  Settings → Account & sync. Nothing else in the app needs an account; it stays local-first.
- A confirmation or reset link is picked up from the URL on load (`detectSessionInUrl`), so it
  works on a device that has never opened the app. The onboarding screen has a sign-in link for
  exactly that case.
- The record is one upsert per change into `records.snapshot` (jsonb). Conflict policy: last
  write wins, except that an empty device never overwrites a real record.
- Auto-sync runs five seconds after a change, one sync at a time; "Sync now" forces a
  pull+compare.
- The session lives in `localStorage` under `discipline-os-auth`; signing out removes it and
  leaves the record on the device.

Without a Supabase project the panel says so and the app stays local-only — nothing breaks.

### GitHub gist (the original path, still there)

Settings → Account & sync → GitHub, with a token scoped to `gist`. The record becomes one
private gist in that account, no backend at all.

- Token lives in this browser's storage only, and is never written into the synced data.
- Revoke any time from github.com/settings/tokens, or Disconnect in the app.

Both providers sit behind the same small adapter surface in `src/lib/` (`supabaseSync.ts` and
`sync.ts` implement whoami / pull / push), so the store does not care which one is signed in.

## Deploy

Static build, relative paths (`base: './'`), service worker for offline. Currently live at
https://anushreeanu035.github.io/discipline-os/ from the `gh-pages` branch:

```bash
npx vite build
cp -r dist /tmp/pages && cd /tmp/pages && git init && touch .nojekyll
git add -A && git commit -m "deploy" && git branch -M gh-pages
git remote add origin https://github.com/anushreeanu035/discipline-os.git && git push -f origin gh-pages
```

## What is deliberately mocked

- The Mentor's language is a deterministic engine over your own record and the curriculum (`src/lib/engine.ts` → `mentorReply`). The prompts and modes are the production shape; connect a model key to run them live.
- Data is in `localStorage`, and in `records` (Postgres) once an account is signed in.
- A browser cannot see phone apps. Android usage stats and app blocking need the native shell.

## Structure

```
src/lib/types.ts        domain model
src/lib/supabase.ts     project config (build-time env or runtime supabase.json) + client
src/lib/supabaseSync.ts email accounts, password reset, record pull/push, friendly errors
supabase/schema.sql     records table + row-level-security policies
src/lib/curriculum.ts   seeds (curriculum shapes) + code challenge bank
src/lib/engine.ts       planning, quizzes, grading, code runner, metrics, patterns, mentor
src/store.ts            state, persistence, demo history
src/three/Scenes.tsx    Citadel, constellation, mentor orb (+ CSS fallbacks when WebGL is absent)
src/components/         shell, gate, tribunal, UI primitives
src/views/              Today, Goals, Missions, Focus Room, Teacher, Analytics, ...
```
