import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  addDays,
  buildGoal,
  clamp,
  computeMetrics,
  detectPatterns,
  flatten,
  planDay,
  reportFor,
  today,
  uid,
} from './lib/engine'
import { SyncError, findGist, newer, push, pull, whoami } from './lib/sync'
import type { Snapshot } from './lib/sync'
import {
  SupabaseError,
  currentAccount,
  pullRecord,
  pushRecord,
  sendPasswordReset,
  setNewPassword,
  signInWithEmail,
  signOutAccount,
  signUpWithEmail,
} from './lib/supabaseSync'
import { loadSupabaseConfig, supabaseReady } from './lib/supabase'
import type {
  ChatMessage,
  Concept,
  DayReport,
  Goal,
  JournalEntry,
  Mission,
  Mode,
  Proof,
  Session,
  Settings,
  Strictness,
  TribunalAction,
} from './lib/types'

let syncInFlight: Promise<void> | null = null

/**
 * Nothing this app generated on its own may survive — not in this browser, and
 * not in a synced record coming back from another device. Seeded records carry a
 * `demo_` id; the seeded journal lines are matched by their exact text.
 */
const SEEDED_LEARNED = 'The pattern clicked once I wrote the invariant down before coding.'
const SEEDED_TOMORROW = 'Start with the build, not the reading.'
const isSeededId = (id: string) => id.startsWith('demo_')
const isSeededJournal = (j: JournalEntry) => j.learned === SEEDED_LEARNED || j.tomorrow === SEEDED_TOMORROW

function zeroConcepts(goals: Goal[]): Goal[] {
  return goals.map((g) => ({
    ...g,
    phases: g.phases.map((p) => ({
      ...p,
      topics: p.topics.map((t) => ({
        ...t,
        concepts: t.concepts.map((c) => ({ ...c, mastery: 0, tested: 0, lastTested: undefined, nextTest: undefined })),
      })),
    })),
  }))
}

/** A device that has never held anything real — no record, and not even a goal. */
function isEmptyDevice(snapshot: Snapshot) {
  const d = snapshot.data as Record<string, any>
  const records = ['missions', 'proofs', 'sessions', 'journal', 'reports'].reduce(
    (n, k) => n + (Array.isArray(d[k]) ? (d[k] as unknown[]).length : 0),
    0,
  )
  return records === 0 && (d.goals ?? []).length === 0
}

/** True when a pulled record still carries records this app invented. */
export function hasSeededRecords(snapshot: Snapshot): boolean {
  const d = snapshot.data as Record<string, any>
  return (
    (d.missions ?? []).some((m: Mission) => isSeededId(m.id)) ||
    (d.proofs ?? []).some((p: Proof) => isSeededId(p.id)) ||
    (d.sessions ?? []).some((x: Session) => isSeededId(x.id)) ||
    (d.journal ?? []).some((j: JournalEntry) => isSeededJournal(j))
  )
}

/** Strip seeded records out of a snapshot pulled from the network. */
export function stripSeededSnapshot(snapshot: Snapshot): Snapshot {
  const d = snapshot.data as Record<string, any>
  const missions: Mission[] = d.missions ?? []
  const proofs: Proof[] = d.proofs ?? []
  const sessions: Session[] = d.sessions ?? []
  const journal: JournalEntry[] = d.journal ?? []
  const seeded =
    missions.some((m) => isSeededId(m.id)) ||
    proofs.some((p) => isSeededId(p.id)) ||
    sessions.some((x) => isSeededId(x.id)) ||
    journal.some(isSeededJournal)
  if (!seeded) return snapshot
  return {
    ...snapshot,
    data: {
      ...d,
      goals: zeroConcepts(d.goals ?? []),
      missions: missions.filter((m) => !isSeededId(m.id)),
      proofs: proofs.filter((p) => !isSeededId(p.id)),
      sessions: sessions.filter((x) => !isSeededId(x.id)),
      journal: journal.filter((j) => !isSeededJournal(j)),
    },
  }
}

export interface SyncState {
  status: 'off' | 'connected' | 'syncing' | 'error'
  provider?: 'github' | 'supabase'
  login?: string
  name?: string
  avatar?: string
  token?: string
  gistId?: string
  email?: string
  userId?: string
  notice?: string
  recoveryMode?: boolean
  lastSyncedAt?: string
  error?: string
}

interface State {
  sync: SyncState
  connectSync: (token: string) => Promise<void>
  disconnectSync: () => void
  setSync: (s: Partial<SyncState>) => void
  syncNow: (force?: boolean) => Promise<void>
  signUpEmail: (email: string, password: string) => Promise<void>
  signInEmail: (email: string, password: string) => Promise<void>
  resetEmail: (email: string) => Promise<boolean>
  signOutEmail: () => Promise<void>
  saveNewPassword: (password: string) => Promise<boolean>
  restoreAccount: () => Promise<void>
  snapshot: () => Snapshot
  settings: Settings
  goals: Goal[]
  missions: Mission[]
  proofs: Proof[]
  sessions: Session[]
  journal: JournalEntry[]
  reports: DayReport[]
  chat: ChatMessage[]
  lastPlanDate?: string

  onboard: (p: { name: string; goal: string; hoursPerWeek: number; bedtime: string; strictness: Strictness }) => void
  updateSettings: (p: Partial<Settings>) => void
  ensureToday: () => void
  addGoal: (raw: string, hours: number) => void
  addMission: (m: Mission) => void
  startMission: (id: string) => void
  verifyMission: (id: string, proof: Proof) => void
  failMission: (id: string, gap: string) => void
  logSession: (s: Session) => void
  saveJournal: (j: JournalEntry) => void
  setTribunal: (date: string, action: TribunalAction, explanation?: string) => void
  shrinkMission: (id: string) => void
  sendChat: (text: string, mode: Mode, reply: string) => void
  setMode: (mode: Mode) => void
  mode: Mode
  reset: () => void
  purgeSeededData: () => boolean
  startFreshFromToday: () => void
}

const defaultSettings: Settings = {
  name: '',
  goalText: '',
  hoursPerWeek: 14,
  bedtime: '23:00',
  strictness: 'mentor',
  lite: false,
  onboarded: false,
}

const emptyJournal = (date: string): JournalEntry => ({
  date,
  learned: '',
  struggled: '',
  clicked: '',
  unfinished: '',
  tomorrow: '',
})

const NEXT = (mastery: number) => {
  if (mastery >= 0.85) return 30
  if (mastery >= 0.7) return 15
  if (mastery >= 0.5) return 7
  return 2
}

function applyConceptUpdate(goals: Goal[], conceptId: string | undefined, passed: boolean, strength: number): Goal[] {
  if (!conceptId) return goals
  return goals.map((g) => ({
    ...g,
    phases: g.phases.map((p) => ({
      ...p,
      topics: p.topics.map((t) => ({
        ...t,
        concepts: t.concepts.map((c) => {
          if (c.id !== conceptId) return c
          const mastery = clamp(passed ? Math.max(c.mastery, strength) : Math.max(0, c.mastery - 0.1))
          return {
            ...c,
            mastery,
            tested: c.tested + (passed ? 1 : 0),
            lastTested: today(),
            nextTest: addDays(today(), passed ? NEXT(mastery) : 1),
          } as Concept
        }),
      })),
    })),
  }))
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      sync: { status: 'off' },

      connectSync: async (token) => {
        const clean = token.trim()
        if (!clean) return
        set({ sync: { ...get().sync, status: 'syncing', error: undefined, notice: undefined } })
        try {
          const me = await whoami(clean)
          const gistId = await findGist(clean)
          set({
            sync: { status: 'connected', provider: 'github', login: me.login, name: me.name, avatar: me.avatar, token: clean, gistId },
          })
          await get().syncNow()
        } catch (e) {
          const msg = e instanceof SyncError ? e.message : 'Could not connect to GitHub.'
          set({ sync: { ...get().sync, status: 'error', error: msg, token: undefined } })
        }
      },

      disconnectSync: () => set({ sync: { status: 'off' } }),

      signUpEmail: async (email, password) => {
        const address = email.trim()
        set({ sync: { ...get().sync, status: 'syncing', error: undefined, notice: undefined, provider: 'supabase' } })
        try {
          const { needsConfirm } = await signUpWithEmail(address, password)
          if (needsConfirm) {
            set({
              sync: { status: 'off', provider: 'supabase', email: address, notice: `Confirm your email — we sent a link to ${address}. Open it, then sign in here.` },
            })
            return
          }
          // Confirmation is switched off in the project, so the account is live now.
          const account = await currentAccount()
          if (!account) throw new SupabaseError('The account was created but the session did not start. Sign in instead.', 'auth')
          set({ sync: { status: 'connected', provider: 'supabase', userId: account.userId, email: account.email } })
          await get().syncNow()
        } catch (e) {
          const msg = e instanceof SupabaseError ? e.message : 'Could not create that account.'
          set({ sync: { ...get().sync, status: 'error', error: msg } })
        }
      },

      signInEmail: async (email, password) => {
        set({ sync: { ...get().sync, status: 'syncing', error: undefined, notice: undefined, provider: 'supabase' } })
        try {
          const account = await signInWithEmail(email, password)
          set({ sync: { status: 'connected', provider: 'supabase', userId: account.userId, email: account.email } })
          await get().syncNow()
        } catch (e) {
          const msg = e instanceof SupabaseError ? e.message : 'Could not sign in.'
          set({ sync: { ...get().sync, status: 'error', error: msg, userId: undefined } })
        }
      },

      resetEmail: async (email) => {
        try {
          await sendPasswordReset(email)
          set({ sync: { ...get().sync, email: email.trim(), notice: `Password reset link sent to ${email.trim()}.` } })
          return true
        } catch (e) {
          const msg = e instanceof SupabaseError ? e.message : 'Could not send that link.'
          set({ sync: { ...get().sync, error: msg, status: get().sync.userId ? 'connected' : 'error' } })
          return false
        }
      },

      signOutEmail: async () => {
        try {
          await signOutAccount()
        } catch {
          // A dead session is already signed out as far as this device is concerned.
        }
        set({ sync: { status: 'off', provider: 'supabase', notice: 'Signed out. Your record stays on this device and syncs again when you sign back in.' } })
      },

      saveNewPassword: async (password) => {
        set({ sync: { ...get().sync, error: undefined } })
        try {
          await setNewPassword(password)
          const account = await currentAccount()
          set({
            sync: { status: 'connected', provider: 'supabase', userId: account?.userId, email: account?.email ?? get().sync.email, recoveryMode: false, notice: 'Password updated. You are signed in on this device.' },
          })
          await get().syncNow()
          return true
        } catch (e) {
          const msg = e instanceof SupabaseError ? e.message : 'Could not change the password.'
          set({ sync: { ...get().sync, error: msg } })
          return false
        }
      },

      restoreAccount: async () => {
        if (!supabaseReady()) await loadSupabaseConfig()
        if (!supabaseReady()) return
        if (get().sync.provider === 'github' && get().sync.token) return
        try {
          const account = await currentAccount()
          if (!account) {
            if (get().sync.provider === 'supabase') set({ sync: { ...get().sync, status: 'off', userId: undefined } })
            return
          }
          set({ sync: { status: 'connected', provider: 'supabase', userId: account.userId, email: account.email, error: undefined } })
          await get().syncNow()
        } catch {
          // Stay local-only; the panel explains the state.
        }
      },

      setSync: (partial) => set({ sync: { ...get().sync, ...partial } }),

      snapshot: () => {
        const s = get()
        return {
          brand: 'discipline-os',
          version: 1,
          savedAt: new Date().toISOString(),
          device: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : 'unknown',
          data: {
            settings: s.settings,
            goals: s.goals,
            missions: s.missions,
            proofs: s.proofs,
            sessions: s.sessions,
            journal: s.journal,
            reports: s.reports,
          },
        } as Snapshot
      },

      syncNow: async (force = false) => {
        // One sync at a time: a sign-in, a page load and a data change can all
        // ask at once, and racing them pushes the same record three times.
        if (syncInFlight) return syncInFlight
        const { sync } = get()
        const viaSupabase = sync.provider === 'supabase'
        if (viaSupabase ? !sync.userId : !sync.token || !sync.gistId) return
        syncInFlight = (async () => {
        set({ sync: { ...sync, status: 'syncing', error: undefined } })
        try {
          const pulled = viaSupabase ? await pullRecord(sync.userId!) : await pull(sync.token!, sync.gistId!)
          const seeded = pulled ? hasSeededRecords(pulled) : false
          const remote = pulled ? stripSeededSnapshot(pulled) : null
          if (seeded && remote) {
            // The copy in the cloud still holds invented records: clean it here,
            // before anything can win the comparison and bring them back.
            if (viaSupabase) await pushRecord(sync.userId!, remote)
            else await push(sync.token!, sync.gistId!, remote)
          }
          const local = get().snapshot()
          const winner = force ? 'local' : remote && isEmptyDevice(local) && !isEmptyDevice(remote) ? 'remote' : newer(local, remote)
          if (winner === 'remote' && remote) {
            const d = remote.data as any
            set({
              settings: { ...get().settings, ...(d.settings ?? {}) },
              goals: d.goals ?? [],
              missions: d.missions ?? [],
              proofs: d.proofs ?? [],
              sessions: d.sessions ?? [],
              journal: d.journal ?? [],
              reports: d.reports ?? [],
              sync: { ...get().sync, status: 'connected', lastSyncedAt: remote.savedAt, error: undefined },
            })
            return
          }
          const stamped = { ...local, savedAt: new Date().toISOString() }
          if (viaSupabase) await pushRecord(sync.userId!, stamped)
          else await push(sync.token!, sync.gistId!, stamped)
          set({ sync: { ...get().sync, status: 'connected', lastSyncedAt: stamped.savedAt, error: undefined } })
        } catch (e) {
          const msg = e instanceof SyncError || e instanceof SupabaseError ? e.message : 'Sync failed.'
          set({ sync: { ...get().sync, status: 'error', error: msg } })
        }
        })()
        try {
          await syncInFlight
        } finally {
          syncInFlight = null
        }
      },

      settings: defaultSettings,
      goals: [],
      missions: [],
      proofs: [],
      sessions: [],
      journal: [],
      reports: [],
      chat: [],
      mode: 'teacher',

      onboard: ({ name, goal, hoursPerWeek, bedtime, strictness }) => {
        const built = buildGoal(goal, hoursPerWeek)
        const settings: Settings = { name, goalText: goal, hoursPerWeek, bedtime, strictness, lite: false, onboarded: true }
        set({ settings, goals: [built], missions: [], proofs: [], sessions: [], journal: [], reports: [], chat: [], lastPlanDate: today() })
        get().ensureToday()
      },

      updateSettings: (p) => set({ settings: { ...get().settings, ...p } }),

      ensureToday: () => {
        const s = get()
        const date = today()
        const goal = s.goals.find((g) => g.status === 'active')
        if (!goal) return
        if (s.missions.some((m) => m.date === date)) return
        const created = planDay(goal, date, (s.settings.hoursPerWeek / 7) * 60)
        set({ missions: [...s.missions, ...created], lastPlanDate: date })
      },

      addGoal: (raw, hours) => {
        const g = buildGoal(raw, hours)
        set({ goals: [...get().goals, g] })
        get().ensureToday()
      },

      addMission: (m) => set({ missions: [...get().missions, m] }),

      startMission: (id) =>
        set({
          missions: get().missions.map((m) => (m.id === id && m.state === 'not_started' ? { ...m, state: 'in_progress' } : m)),
        }),

      verifyMission: (id, proof) => {
        const s = get()
        const mission = s.missions.find((m) => m.id === id)
        if (!mission) return
        const strength = mission.type === 'code' || mission.type === 'project' ? 0.9 : mission.type === 'revise' ? 0.8 : 0.7
        set({
          missions: s.missions.map((m) =>
            m.id === id ? { ...m, state: 'verified', verifiedAt: new Date().toISOString(), gap: proof.gap } : m,
          ),
          proofs: [...s.proofs, proof],
          goals: applyConceptUpdate(s.goals, mission.conceptId, true, strength),
        })
      },

      failMission: (id, gap) => {
        const s = get()
        const mission = s.missions.find((m) => m.id === id)
        if (!mission) return
        set({
          missions: s.missions.map((m) =>
            m.id === id ? { ...m, state: 'in_progress', attempts: m.attempts + 1, gap } : m,
          ),
          proofs: [
            ...s.proofs,
            {
              id: uid('proof'),
              missionId: id,
              kind: mission.type,
              at: new Date().toISOString(),
              verdict: 'failed',
              score: 0,
              gap,
              summary: 'Gate failed — the mission returns tomorrow with the gap named.',
            },
          ],
          goals: applyConceptUpdate(s.goals, mission.conceptId, false, 0),
        })
      },

      logSession: (sess) => set({ sessions: [...get().sessions, sess] }),

      saveJournal: (j) =>
        set({ journal: [...get().journal.filter((x) => x.date !== j.date), j] }),

      setTribunal: (date, action, explanation) => {
        const s = get()
        const rep = reportFor(s.missions, s.sessions, date)
        set({ reports: [...s.reports.filter((r) => r.date !== date), { ...rep, action, explanation }] })
      },

      shrinkMission: (id) =>
        set({
          missions: get().missions.map((m) =>
            m.id === id
              ? {
                  ...m,
                  minutes: 15,
                  title: `Essential · ${m.title.split('· ')[1] ?? m.title}`,
                  proof: 'Gate · smallest honest version still passes',
                }
              : m,
          ),
        }),

      sendChat: (text, mode, reply) =>
        set({
          chat: [
            ...get().chat,
            { id: uid('msg'), role: 'user', mode, text, at: new Date().toISOString() },
            { id: uid('msg'), role: 'mentor', mode, text: reply, at: new Date().toISOString() },
          ],
        }),

      setMode: (mode) => set({ mode }),

      /**
       * Removes anything this app once generated on its own — the onboarding
       * sample history, whose records are stamped with a `demo_` id — and puts
       * the concept mastery those faked proofs moved back to zero. Real work is
       * never touched: only `demo_` records and the exact seeded journal lines
       * go. Returns true when something was removed.
       */
      purgeSeededData: () => {
        const s = get()
        const date = today()
        const found =
          s.missions.some((m) => isSeededId(m.id)) ||
          s.proofs.some((p) => isSeededId(p.id)) ||
          s.sessions.some((x) => isSeededId(x.id)) ||
          s.journal.some(isSeededJournal)
        if (!found) return false
        set({
          // Goal and today's plan stay; only the unearned past goes.
          goals: zeroConcepts(s.goals),
          missions: s.missions.filter((m) => m.date >= date && !isSeededId(m.id)),
          proofs: s.proofs.filter((p) => !isSeededId(p.id)),
          sessions: s.sessions.filter((x) => !isSeededId(x.id)),
          reports: s.reports.filter((r) => r.date >= date),
          journal: s.journal.filter((j) => !isSeededJournal(j)),
        })
        void get().syncNow(true)
        return true
      },

      /** Discard everything dated before today. Keeps the goal and today's plan. */
      startFreshFromToday: () => {
        const s = get()
        const date = today()
        set({
          goals: s.goals.map((g) => ({
            ...g,
            phases: g.phases.map((p) => ({
              ...p,
              topics: p.topics.map((t) => ({
                ...t,
                concepts: t.concepts.map((c) => ({ ...c, mastery: 0, tested: 0, lastTested: undefined, nextTest: undefined })),
              })),
            })),
          })),
          missions: s.missions.filter((m) => m.date >= date),
          proofs: [],
          sessions: [],
          reports: [],
          journal: [],
          chat: [],
        })
        void get().syncNow(true)
      },

      reset: () =>
        set({
          sync: { status: 'off' },
          settings: defaultSettings,
          goals: [],
          missions: [],
          proofs: [],
          sessions: [],
          journal: [],
          reports: [],
          chat: [],
        }),
    }),
    { name: 'discipline-os-v1' },
  ),
)

/* selectors */
export const useMetrics = () => {
  const { missions, sessions, proofs, goals } = useStore()
  return computeMetrics(missions, sessions, proofs, goals)
}

export const usePatterns = () => {
  const { missions, sessions } = useStore()
  return detectPatterns(missions, sessions)
}

export const useActiveGoal = () => useStore((s) => s.goals.find((g) => g.status === 'active'))
