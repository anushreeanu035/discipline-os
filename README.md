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

Sign in from **Settings → Account & sync** with a GitHub token that has only the `gist` scope
(link is in the panel). The app then keeps the whole record as one **private gist** in that
account, so the same login on another device restores the streak, the Citadel and the evidence
vault. There is no backend to run and no server of ours in the middle.

- Token lives in this browser's storage only, and is never written into the synced data.
- Conflict policy: last write wins, except that an empty device never overwrites a real record.
- Auto-sync runs five seconds after a change; "Sync now" forces a pull+compare.
- Revoke any time from github.com/settings/tokens, or Disconnect in the app.

For email/password accounts for people without GitHub, the same adapter surface
(`whoami` / `pull` / `push` in `src/lib/sync.ts`) is where a Supabase project would plug in.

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
- Data is in `localStorage`. Production moves it to Postgres + pgvector behind sign-in.
- A browser cannot see phone apps. Android usage stats and app blocking need the native shell.

## Structure

```
src/lib/types.ts        domain model
src/lib/curriculum.ts   seeds (curriculum shapes) + code challenge bank
src/lib/engine.ts       planning, quizzes, grading, code runner, metrics, patterns, mentor
src/store.ts            state, persistence, demo history
src/three/Scenes.tsx    Citadel, constellation, mentor orb (+ CSS fallbacks when WebGL is absent)
src/components/         shell, gate, tribunal, UI primitives
src/views/              Today, Goals, Missions, Focus Room, Teacher, Analytics, ...
```
