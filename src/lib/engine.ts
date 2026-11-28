import { AI, COMM, DSA, MATH, READING, challengeFor, genericSeed } from './curriculum'
import type {
  Concept,
  DayReport,
  Goal,
  Mission,
  Pattern,
  Proof,
  Session,
  Strictness,
} from './types'
import type { CodeChallenge, Seed as SeedType } from './curriculum'

/* ------------------------------------------------------------------ utils */

export const today = (d = new Date()) => {
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10)
}

export const addDays = (iso: string, n: number) => {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return today(d)
}

export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 86400000)

export const uid = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 9)}`

export const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n))

function hash(str: string) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function rng(seed: string) {
  let a = hash(seed)
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(arr: T[], seed: string): T[] {
  const r = rng(seed)
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/* --------------------------------------------------------------- planning */

const SEEDS: { re: RegExp; seed: SeedType }[] = [
  { re: /\b(dsa|data structure|algorithm|leetcode|coding interview|competitive)/i, seed: DSA },
  { re: /\b(ai|ml|machine learning|deep learning|llm|rag|agent|genai|generative|neural|nlp)/i, seed: AI },
  { re: /\b(math|statistic|probability|linear algebra|calculus|algebra)/i, seed: MATH },
  { re: /\b(read|book|documentation|paper|literature)/i, seed: READING },
  { re: /\b(communicat|speak|speaking|presentation|writing|interview skill|soft skill)/i, seed: COMM },
]

function pickSeed(goal: string): SeedType {
  const found = SEEDS.find((s) => s.re.test(goal))
  return found ? found.seed : genericSeed(goal)
}

export function buildGoal(raw: string, hoursPerWeek: number): Goal {
  const seed: SeedType = pickSeed(raw)
  const title = raw.trim().replace(/\s+/g, ' ').replace(/[.!?]+$/, '')
  let n = 0
  return {
    id: uid('goal'),
    title: title.length > 90 ? title.slice(0, 90) + '…' : title,
    raw,
    hoursPerWeek,
    createdAt: new Date().toISOString(),
    status: 'active',
    phases: seed.phases.map((ph, pi) => ({
      id: `p${pi + 1}`,
      title: ph.title,
      subtitle: ph.subtitle,
      hours: ph.hours,
      topics: ph.topics.map((t, ti) => ({
        id: `p${pi + 1}t${ti + 1}`,
        title: t.title,
        hours: t.hours,
        kind: t.kind,
        concepts: t.concepts.map((c) => {
          n += 1
          return {
            id: `c${n}`,
            name: c.name,
            blurb: c.blurb,
            mastery: 0,
            tested: 0,
          } as Concept
        }),
      })),
    })),
  }
}

export interface FlatConcept {
  concept: Concept
  topicTitle: string
  topicId: string
  topicKind: 'read' | 'code' | 'build'
  phaseTitle: string
  index: number
}

export function flatten(goal: Goal): FlatConcept[] {
  const out: FlatConcept[] = []
  goal.phases.forEach((ph) =>
    ph.topics.forEach((t) =>
      t.concepts.forEach((c) =>
        out.push({
          concept: c,
          topicTitle: t.title,
          topicId: t.id,
          topicKind: t.kind,
          phaseTitle: ph.title,
          index: out.length,
        }),
      ),
    ),
  )
  return out
}

export function goalProgress(goal: Goal) {
  const all = flatten(goal)
  const done = all.filter((f) => f.concept.mastery >= 0.8).length
  const hours = goal.phases.reduce((s, p) => s + p.hours, 0)
  return {
    concepts: all.length,
    verified: done,
    pct: all.length ? Math.round((done / all.length) * 100) : 0,
    hours,
    hoursDone: Math.round(all.reduce((s, f) => s + (f.concept.mastery >= 0.8 ? 1 : 0), 0) * (hours / Math.max(all.length, 1))),
  }
}

function missionType(topicKind: FlatConcept['topicKind'], name: string): Mission['type'] {
  if (challengeFor(name)) return 'code'
  if (topicKind === 'build') return 'project'
  return 'learn'
}

function proofFor(type: Mission['type']): string {
  switch (type) {
    case 'code':
      return 'Gate · code must pass every hidden test'
    case 'project':
      return 'Gate · artifact link + what it does'
    case 'revise':
      return 'Gate · recall test, no notes'
    case 'teach':
      return 'Gate · teach-back, graded on accuracy'
    default:
      return 'Gate · 3 questions, 2 to pass'
  }
}

export function makeMission(
  f: FlatConcept,
  goal: Goal,
  date: string,
  type: Mission['type'],
  minutes: number,
): Mission {
  const learning = type === 'revise' ? 'Recall' : type === 'project' ? 'Build' : type === 'code' ? 'Solve' : 'Learn'
  return {
    id: uid('m'),
    date,
    goalId: goal.id,
    topicId: f.topicId,
    conceptId: f.concept.id,
    title: `${learning} · ${f.concept.name}`,
    detail: `${f.topicTitle} — ${f.phaseTitle}`,
    type,
    minutes,
    proof: proofFor(type),
    state: 'not_started',
    attempts: 0,
  }
}

export function planDay(goal: Goal, date: string, dailyMinutes?: number): Mission[] {
  const flat = flatten(goal)
  const budget = Math.max(45, Math.round(dailyMinutes ?? (goal.hoursPerWeek / 7) * 60))
  const missions: Mission[] = []

  // 1. anything due for revision comes first — retention beats novelty
  const due = flat
    .filter((f) => f.concept.nextTest && f.concept.nextTest <= date)
    .sort((a, b) => (a.concept.nextTest! < b.concept.nextTest! ? -1 : 1))
  if (due.length) {
    missions.push(makeMission(due[0], goal, date, 'revise', Math.min(30, Math.round(budget * 0.25))))
  }

  // 2. the next untouched concepts, in curriculum order
  const next = flat.filter((f) => f.concept.tested === 0)
  const remaining = Math.max(2, 3 - missions.length)
  for (const f of next) {
    if (missions.filter((m) => m.type !== 'revise').length >= remaining) break
    const type = missionType(f.topicKind, f.concept.name)
    missions.push(makeMission(f, goal, date, type, Math.round((budget * 0.75) / remaining)))
  }

  // 3. nothing new left: drill the weakest concept instead of idling
  if (missions.length === 0) {
    const weak = [...flat].sort((a, b) => a.concept.mastery - b.concept.mastery)[0]
    if (weak) {
      missions.push(makeMission(weak, goal, date, 'teach', budget))
    }
  }

  return missions.slice(0, 3)
}

/* ------------------------------------------------------------------ quizzes */

export interface QuizQuestion {
  q: string
  options: string[]
  answer: number
}

export function quizFor(concept: Concept, goal: Goal, kind: Mission['type']): QuizQuestion[] {
  const all = flatten(goal)
  const pool = all.filter((f) => f.concept.id !== concept.id)
  const r = rng(concept.id + kind)
  const others = shuffle(pool, concept.id + 'o')

  const blurbs = others.slice(0, 6).map((o) => o.concept.blurb)
  const names = others.slice(0, 6).map((o) => o.concept.name)

  const q1: QuizQuestion = {
    q: `Which of these best describes ${concept.name}?`,
    options: shuffle([concept.blurb, ...blurbs.slice(0, 3)], concept.id + 'q1'),
    answer: 0,
  }
  q1.answer = q1.options.indexOf(concept.blurb)

  const mineTopic = all.find((f) => f.concept.id === concept.id)!
  const otherTopics = [...new Set(all.map((f) => f.topicTitle))].filter((t) => t !== mineTopic.topicTitle)
  const q2: QuizQuestion = {
    q: `Where does ${concept.name} belong in the plan?`,
    options: shuffle([mineTopic.topicTitle, ...shuffle(otherTopics, concept.id + 't').slice(0, 3)], concept.id + 'q2'),
    answer: 0,
  }
  q2.answer = q2.options.indexOf(mineTopic.topicTitle)

  const q3: QuizQuestion = {
    q: 'Which concept does this describe? “' + concept.blurb + '”',
    options: shuffle([concept.name, ...names.slice(0, 3)], concept.id + 'q3'),
    answer: 0,
  }
  q3.answer = q3.options.indexOf(concept.name)

  const questions = [q1, q2, q3]
  // keep only well-formed questions (4 unique options)
  return questions.filter((q) => new Set(q.options).size === q.options.length && q.answer >= 0)
}

export function gradeQuiz(questions: QuizQuestion[], answers: number[]) {
  const correct = questions.reduce((n, q, i) => (answers[i] === q.answer ? n + 1 : n), 0)
  const score = Math.round((correct / Math.max(questions.length, 1)) * 100)
  const passed = correct >= Math.ceil(questions.length * 0.66)
  const missed = questions.filter((q, i) => answers[i] !== q.answer)
  return {
    score,
    correct,
    total: questions.length,
    verdict: (passed ? (correct === questions.length ? 'passed' : 'passed_with_notes') : 'failed') as
      | 'passed'
      | 'passed_with_notes'
      | 'failed',
    gap: passed
      ? missed.length
        ? `Missed: ${missed[0].q.replace(/^Which /, 'which ')}`
        : undefined
      : `You missed ${missed.length} of ${questions.length}. Re-read “${missed[0]?.q ?? ''}” before retrying — the Gate reopens tomorrow.`,
  }
}

/* --------------------------------------------------------------- teach-back */

const CAUSAL = /\b(because|so that|which means|therefore|leads to|results in|due to|hence)\b/i
const EXAMPLE = /\b(for example|for instance|e\.g\.|such as|imagine|consider)\b/i

export function gradeTeachBack(text: string, concept: Concept) {
  const words = text.trim().split(/\s+/).filter(Boolean)
  const lower = text.toLowerCase()
  const nameBits = concept.name
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((w) => w.length > 3)
  const blurBits = concept.blurb
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 5)
  const hitName = nameBits.some((b) => lower.includes(b))
  const hits = blurBits.filter((b) => lower.includes(b)).length
  const density = blurBits.length ? hits / blurBits.length : 0

  let score = 0
  if (words.length >= 40) score += 25
  else if (words.length >= 20) score += 14
  if (hitName) score += 15
  score += Math.round(clamp(density * 2.2, 0, 35))
  if (CAUSAL.test(text)) score += 12
  if (EXAMPLE.test(text)) score += 13
  score = clamp(score, 0, 100)

  const gapParts: string[] = []
  if (words.length < 20) gapParts.push('it is too short to prove understanding')
  if (!CAUSAL.test(text)) gapParts.push('no causal reasoning — say why it works, not just what it is')
  if (!EXAMPLE.test(text)) gapParts.push('no concrete example')
  if (density < 0.18) gapParts.push('the specific terms of the idea are missing')

  const verdict = score >= 75 ? 'passed' : score >= 55 ? 'passed_with_notes' : 'failed'
  return {
    score,
    verdict: verdict as 'passed' | 'passed_with_notes' | 'failed',
    gap: gapParts.length ? `Gap: ${gapParts.slice(0, 2).join('; ')}.` : undefined,
  }
}

export function gradeProject(artifact: string, text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  const hasArtifact = /https?:\/\/|github\.com|\/[\w-]+\/[\w-]+/i.test(artifact) || artifact.trim().length > 12
  let score = 0
  if (hasArtifact) score += 40
  if (words >= 60) score += 35
  else if (words >= 30) score += 22
  if (/\b(i built|i implemented|it does|it returns|it takes|it handles|the result)\b/i.test(text)) score += 15
  if (CONCEPT_WORDS.test(text)) score += 10
  score = clamp(score, 0, 100)
  const gap: string[] = []
  if (!hasArtifact) gap.push('no artifact — a commit, a link or a file is required')
  if (words < 30) gap.push('explain what it does and what you had to solve')
  return {
    score,
    verdict: (score >= 70 ? 'passed' : score >= 50 ? 'passed_with_notes' : 'failed') as
      | 'passed'
      | 'passed_with_notes'
      | 'failed',
    gap: gap.length ? `Gap: ${gap.join('; ')}.` : undefined,
  }
}

const CONCEPT_WORDS = /\b(function|class|api|query|loop|state|model|prompt|index|test|input|output)\b/i

/* --------------------------------------------------------------- code gate */

export interface CodeResult {
  passed: boolean
  total: number
  ok: number
  error?: string
  detail: { input: string; expected: string; got: string; ok: boolean }[]
}

export function runCode(code: string, challenge: CodeChallenge): CodeResult {
  const detail: CodeResult['detail'] = []
  let fn: any
  try {
    // eslint-disable-next-line no-new-func
    fn = new Function(`"use strict";${code}\n;return typeof ${challenge.fn} === 'function' ? ${challenge.fn} : null;`)()
  } catch (e: any) {
    return { passed: false, total: challenge.tests.length, ok: 0, error: String(e?.message ?? e), detail }
  }
  if (typeof fn !== 'function') {
    return { passed: false, total: challenge.tests.length, ok: 0, error: `${challenge.fn} is not defined`, detail }
  }
  for (const t of challenge.tests) {
    try {
      const clone = JSON.parse(JSON.stringify(t.args))
      const got = fn(...clone)
      const ok = JSON.stringify(normalize(got)) === JSON.stringify(normalize(t.expected))
      detail.push({
        input: JSON.stringify(t.args),
        expected: JSON.stringify(t.expected),
        got: JSON.stringify(got) ?? 'undefined',
        ok,
      })
    } catch (e: any) {
      detail.push({ input: JSON.stringify(t.args), expected: JSON.stringify(t.expected), got: 'threw', ok: false })
    }
  }
  const ok = detail.filter((d) => d.ok).length
  return { passed: ok === challenge.tests.length, total: challenge.tests.length, ok, detail }
}

function normalize(v: unknown) {
  if (Array.isArray(v)) return v
  return v === undefined ? null : v
}

/* ---------------------------------------------------------------- measures */

export interface Metrics {
  focusMinutes: number
  verified: number
  planned: number
  completion: number
  consistency: number
  knowledge: number
  distraction: number
  retention: number
  streak: number
  series: { date: string; minutes: number; verified: number }[]
  totalVerified: number
  totalProofs: number
}

export function computeMetrics(
  missions: Mission[],
  sessions: Session[],
  proofs: Proof[],
  goals: Goal[],
): Metrics {
  const t = today()
  const last14 = Array.from({ length: 14 }, (_, i) => addDays(t, i - 13))
  const series = last14.map((d) => ({
    date: d,
    minutes: Math.round(sessions.filter((s) => s.startedAt.slice(0, 10) === d).reduce((n, s) => n + s.focusSec / 60, 0)),
    verified: missions.filter((m) => m.date === d && m.state === 'verified').length,
  }))

  const recent = missions.filter((m) => last14.includes(m.date))
  const planned = recent.length
  const verified = recent.filter((m) => m.state === 'verified').length
  const activeDays = new Set(recent.filter((m) => m.state === 'verified').map((m) => m.date)).size

  const concepts = goals.flatMap((g) => flatten(g).map((f) => f.concept))
  const testedConcepts = concepts.filter((c) => c.tested > 0)
  const knowledge = testedConcepts.length
    ? Math.round((testedConcepts.reduce((n, c) => n + c.mastery, 0) / testedConcepts.length) * 100)
    : 0

  const focusMinutes = Math.round(sessions.reduce((n, s) => n + s.focusSec / 60, 0))
  const distract = sessions.length
    ? Math.round(
        (sessions.reduce((n, s) => n + s.distractionSec, 0) /
          Math.max(1, sessions.reduce((n, s) => n + s.focusSec + s.distractionSec, 0))) *
          100,
      )
    : 0

  const revisions = proofs.filter((p) => p.kind === 'revise')
  const retention = revisions.length
    ? Math.round((revisions.filter((p) => p.verdict !== 'failed').length / revisions.length) * 100)
    : 0

  let streak = 0
  for (let i = 0; i < 60; i++) {
    const d = addDays(t, -i)
    if (missions.some((m) => m.date === d && m.state === 'verified')) streak += 1
    else if (i > 0) break
  }

  return {
    focusMinutes,
    verified,
    planned,
    completion: planned ? Math.round((verified / planned) * 100) : 0,
    consistency: Math.round((activeDays / 14) * 100),
    knowledge,
    distraction: distract,
    retention,
    streak,
    series,
    totalVerified: missions.filter((m) => m.state === 'verified').length,
    totalProofs: proofs.length,
  }
}

export function reportFor(missions: Mission[], sessions: Session[], date: string): DayReport {
  const day = missions.filter((m) => m.date === date)
  const verified = day.filter((m) => m.state === 'verified').length
  const focus = sessions.filter((s) => s.startedAt.slice(0, 10) === date).reduce((n, s) => n + s.focusSec / 60, 0)
  const total = sessions
    .filter((s) => s.startedAt.slice(0, 10) === date)
    .reduce((n, s) => n + s.focusSec + s.distractionSec, 0)
  const distraction = total ? Math.round(((total - focus) / total) * 100) : 0
  return {
    date,
    planned: day.length,
    verified,
    pct: day.length ? Math.round((verified / day.length) * 100) : 0,
    focusMinutes: Math.round(focus),
    distraction,
  }
}

/* ---------------------------------------------------------------- patterns */

export function detectPatterns(missions: Mission[], sessions: Session[], todayISO = today()): Pattern[] {
  const out: Pattern[] = []
  const last10 = missions.filter((m) => daysBetween(m.date, todayISO) <= 9)

  const byTopic = new Map<string, Mission[]>()
  last10.forEach((m) => {
    const key = m.detail
    byTopic.set(key, [...(byTopic.get(key) ?? []), m])
  })

  byTopic.forEach((list, topic) => {
    const missed = list.filter((m) => m.state !== 'verified')
    if (missed.length >= 2) {
      out.push({
        id: `pat_topic_${topic}`,
        kind: 'postponement',
        line: `You have left “${topic}” unfinished ${missed.length} times in the last ten days.`,
        evidence: `Dates: ${[...new Set(missed.map((m) => m.date))].join(', ')}.`,
        severity: missed.length >= 3 ? 'high' : 'medium',
        firstSeen: missed[0].date,
        lastSeen: missed[missed.length - 1].date,
      })
    }
  })

  const plannedMin = last10.reduce((n, m) => n + m.minutes, 0)
  const focusedMin = Math.round(
    sessions
      .filter((s) => daysBetween(s.startedAt.slice(0, 10), todayISO) <= 9)
      .reduce((n, s) => n + s.focusSec / 60, 0),
  )
  if (plannedMin > 0 && focusedMin < plannedMin * 0.5 && last10.length >= 4) {
    out.push({
      id: 'pat_plan_vs_do',
      kind: 'planning',
      line: `You planned ${Math.round(plannedMin / 60)} hours in ten days and logged ${Math.round(focusedMin / 60)} focused.`,
      evidence: `${last10.length} missions scheduled, ${focusedMin} minutes of real session time.`,
      severity: 'high',
      firstSeen: last10[0].date,
      lastSeen: last10[last10.length - 1].date,
    })
  }

  const readOnly = last10.filter((m) => m.type === 'learn' && m.state === 'verified')
  const built = last10.filter((m) => (m.type === 'code' || m.type === 'project') && m.state === 'verified')
  if (readOnly.length >= 3 && built.length === 0) {
    out.push({
      id: 'pat_no_build',
      kind: 'implementation',
      line: `You verified ${readOnly.length} study missions and zero builds. You are learning about the work instead of doing it.`,
      evidence: 'Only “Learn” gates passed in the last ten days.',
      severity: 'medium',
      firstSeen: readOnly[0].date,
      lastSeen: readOnly[readOnly.length - 1].date,
    })
  }

  const flagged = sessions.filter((s) => s.flagged)
  if (flagged.length >= 2) {
    out.push({
      id: 'pat_fast',
      kind: 'underestimation',
      line: `${flagged.length} sessions finished implausibly fast for the work claimed.`,
      evidence: 'Flagged sessions required extra proof before verifying.',
      severity: 'medium',
      firstSeen: flagged[0].startedAt.slice(0, 10),
      lastSeen: flagged[flagged.length - 1].startedAt.slice(0, 10),
    })
  }

  return out
}

/* --------------------------------------------------------------- the mentor */

export function mentorReply(
  input: string,
  mode: 'teacher' | 'examiner' | 'sergeant',
  goal: Goal | undefined,
  strictness: Strictness,
  facts: { verified: number; planned: number; focusMinutes: number; streak: number },
): string {
  const q = input.toLowerCase().trim()
  const flat = goal ? flatten(goal) : []
  const concept =
    flat.find((f) => q.includes(f.concept.name.toLowerCase()))?.concept ??
    flat.find((f) => f.concept.name.toLowerCase().split(' ').some((w) => w.length > 5 && q.includes(w)))?.concept

  const name = goal?.title ?? 'your goal'

  if (mode === 'examiner') {
    if (!concept) {
      return `No notes, no hints. Pick the concept and I will ask three questions that get harder. If you cannot name it yet, that is itself an answer — say what you were studying an hour ago.`
    }
    return `Examining “${concept.name}”. No looking it up.\n\n1. In one sentence, what is it for?\n2. ${concept.name} — what breaks if you get it wrong?\n3. Give an example where you used it, or would use it.\n\nAnswer all three, then I score you.`
  }

  if (mode === 'sergeant') {
    const rate = facts.planned ? Math.round((facts.verified / facts.planned) * 100) : 0
    const open = facts.planned - facts.verified
    if (/tired|sleep|late|tomorrow|stuck|hard|can'?t|give up/i.test(q)) {
      return `Understood. Noted, not negotiated.\n\nYou have verified ${facts.verified} of ${facts.planned} missions and logged ${facts.focusMinutes} focused minutes. ${open > 0 ? `${open} are open.` : 'Everything asked of you is done.'}\n\nPick one: the smallest version of the next mission, ten minutes on it, or a written reason it moves to tomorrow. Silence is not an option on this one.\n\n${rate < 50 ? 'And before you plan anything new: your plan is currently bigger than your output. I will cut it before I add to it.' : 'Keep this pace and the plan holds.'}`
    }
    return `Here is the evidence, not the encouragement.\n\n${facts.verified} of ${facts.planned} missions verified. ${facts.focusMinutes} focused minutes. Streak: ${facts.streak} day${facts.streak === 1 ? '' : 's'}.\n\n${rate >= 80 ? 'That is the standard. Next mission, now — and do not spend the momentum on planning.' : 'That is below the standard you set for yourself. Choose the next mission and start it inside the next two minutes. If it is too big, tell me and I will cut it down — but it does not disappear.'}`
  }

  // teacher
  if (!concept) {
    return `Good. We work on “${name}”.\n\nTell me which of these is true right now:\n\n• you have not started the topic,\n• you have read it and it did not stick,\n• you can explain it but cannot use it.\n\nEach one gets a different treatment, so name the one that fits and I will take it from there.`
  }
  return `Let us take “${concept.name}”.\n\n${concept.blurb}\n\nWhy it matters: it is the piece that later topics in ${flat.find((f) => f.concept.id === concept.id)?.phaseTitle ?? 'this phase'} are built on, so a gap here quietly costs you three topics later.\n\nNow the part that makes it yours: explain it back to me in your own words, with one example. If you cannot yet, tell me that and I will break it into two smaller ideas.`
}
