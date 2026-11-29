export type Strictness = 'coach' | 'mentor' | 'sergeant'
export type MissionType = 'learn' | 'code' | 'quiz' | 'project' | 'revise' | 'teach'
export type MissionState = 'not_started' | 'in_progress' | 'verified'
export type Verdict = 'passed' | 'passed_with_notes' | 'failed'
export type Mode = 'teacher' | 'examiner' | 'sergeant'

export interface Concept {
  id: string
  name: string
  blurb: string
  mastery: number // 0..1
  tested: number
  lastTested?: string
  nextTest?: string
}

export interface Topic {
  id: string
  title: string
  hours: number
  kind: 'read' | 'code' | 'build'
  concepts: Concept[]
}

export interface Phase {
  id: string
  title: string
  subtitle: string
  hours: number
  topics: Topic[]
}

export interface Goal {
  id: string
  title: string
  raw: string
  hoursPerWeek: number
  createdAt: string
  phases: Phase[]
  status: 'active' | 'done'
}

export interface Mission {
  id: string
  date: string // yyyy-mm-dd
  goalId: string
  topicId: string
  conceptId?: string
  title: string
  detail: string
  type: MissionType
  minutes: number
  proof: string
  state: MissionState
  verifiedAt?: string
  attempts: number
  suspicion?: boolean
  gap?: string
}

export interface Proof {
  id: string
  missionId: string
  kind: string
  at: string
  verdict: Verdict
  score: number // 0..100
  gap?: string
  summary: string
  artifact?: string
}

export interface Checkin {
  q: string
  a: string
  at: string
}

export interface Session {
  id: string
  missionId: string
  startedAt: string
  endedAt: string
  focusSec: number
  distractionSec: number
  interruptions: number
  checkins: Checkin[]
  flagged: boolean
}

export interface JournalEntry {
  date: string
  learned: string
  struggled: string
  clicked: string
  unfinished: string
  tomorrow: string
}

export type TribunalAction = 'essential' | 'reschedule' | 'declare' | 'complete'

export interface DayReport {
  date: string
  planned: number
  verified: number
  pct: number
  focusMinutes: number
  distraction: number
  action?: TribunalAction
  explanation?: string
}

export interface Pattern {
  id: string
  kind: string
  line: string
  evidence: string
  severity: 'low' | 'medium' | 'high'
  firstSeen: string
  lastSeen: string
}

export interface Settings {
  name: string
  goalText: string
  hoursPerWeek: number
  bedtime: string
  strictness: Strictness
  lite: boolean
  onboarded: boolean
  /** True while the record still carries the onboarding sample history. */
  demo?: boolean
}

export interface ChatMessage {
  id: string
  role: 'user' | 'mentor'
  mode: Mode
  text: string
  at: string
}
