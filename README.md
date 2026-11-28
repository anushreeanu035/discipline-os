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
