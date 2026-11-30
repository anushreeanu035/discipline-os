import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  HardDrive,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from 'lucide-react'
import { useStore, useMetrics } from '../store'
import { Badge, Bar, Panel, Ring, Sparkline } from '../components/ui'
import { Citadel, MentorOrb } from '../three/Scenes'
import { Gate } from '../components/Gate'
import { Tribunal } from '../components/Tribunal'
import { today } from '../lib/engine'
import type { Mission } from '../lib/types'

const greeting = () => {
  const h = new Date().getHours()
  if (h < 5) return 'It is late'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

type Briefing = 'ready' | 'procrastinating' | 'help' | null

export function Today({ go }: { go: (v: string) => void }) {
  const { settings, missions, goals, sessions, journal, proofs, sync, shrinkMission, startMission } = useStore()
  const metrics = useMetrics()
  const date = today()
  const dayMissions = missions.filter((m) => m.date === date)
  const verified = dayMissions.filter((m) => m.state === 'verified').length
  const [gate, setGate] = useState<Mission | null>(null)
  const [tribunal, setTribunal] = useState(false)
  const key = `brief-${date}`
  const [briefing, setBriefing] = useState<Briefing>(() => (localStorage.getItem(key) as Briefing) ?? null)

  const answer = (b: Briefing) => {
    setBriefing(b)
    if (b) localStorage.setItem(key, b)
    if (b === 'procrastinating' && dayMissions[0]) shrinkMission(dayMissions[0].id)
    if (b === 'help') go('teacher')
  }

  const focusToday = Math.round(
    sessions.filter((s) => s.startedAt.slice(0, 10) === date).reduce((n, s) => n + s.focusSec / 60, 0),
  )
  const pct = dayMissions.length ? Math.round((verified / dayMissions.length) * 100) : 0
  const hour = new Date().getHours()
  const tribunalReady = hour >= 18 || (dayMissions.length > 0 && verified === dayMissions.length)
  const journalDone = journal.some((j) => j.date === date)
  const failures = proofs.filter((p) => p.verdict === 'failed').length

  const overdue = useMemo(
    () => missions.filter((m) => m.date < date && m.state !== 'verified').slice(-4).reverse(),
    [missions, date],
  )

  return (
    <div className="page-body today-page">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          <MentorOrb state={briefing === 'help' ? 'teacher' : briefing === 'procrastinating' ? 'idle' : 'calm'} size={56} />
          <div>
            <p className="text-[11px] font-medium tracking-[0.16em] text-dim uppercase">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
            <h1 className="page-title mt-1 font-display font-semibold tracking-tight">
              {greeting()}, {settings.name || 'you'}.
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!sync.userId && !sync.gistId && (
            <button
              onClick={() => go('settings')}
              title="This record lives in this browser. Create an account and it follows you to every device."
              className="order-first flex w-full items-center justify-center gap-1.5 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2.5 py-[3px] text-[11px] font-medium text-[#FDE68A] transition hover:border-[#F59E0B]/70 hover:bg-[#F59E0B]/18 sm:order-none sm:w-auto"
            >
              <HardDrive size={12} />
              <span className="hidden sm:inline">Sign in to keep this record</span>
              <span className="sm:hidden">This record is on this device only</span>
              <ArrowRight size={11} />
            </button>
          )}
          <Badge tone={settings.strictness === 'sergeant' ? 'bad' : settings.strictness === 'coach' ? 'good' : 'info'}>
            <ShieldCheck size={12} /> {settings.strictness === 'sergeant' ? 'Drill sergeant' : settings.strictness === 'coach' ? 'Coach' : 'Mentor'} mode
          </Badge>
          <Badge tone="neutral">
            <Flame size={12} /> {metrics.streak} day streak
          </Badge>
        </div>
      </header>

      {/* briefing */}
      {!briefing && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="briefing-card glass relative overflow-hidden p-5">
          <div className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-[#38E1FF]/10 blur-3xl" />
          <div className="briefing-body relative">
            <div className="briefing-text min-w-0">
              <p className="briefing-label text-[11px] font-medium tracking-[0.14em] text-[#38E1FF] uppercase">Morning briefing</p>
              <h2 className="briefing-title mt-[clamp(6px,1.4vh,8px)] max-w-2xl font-display text-[clamp(16px,2.3vh,19px)] leading-snug font-medium">
                Today is not another day for making plans and doing nothing. You have{' '}
                <span className="text-[#38E1FF]">{dayMissions.length || 3} missions</span> and{' '}
                {dayMissions.reduce((n, m) => n + m.minutes, 0)} minutes of work that require proof.
              </h2>
              <p className="briefing-q mt-[clamp(4px,1vh,8px)] text-[13px] text-muted">Before we start — which one is true?</p>
            </div>
            <div className="briefing-actions mt-[clamp(8px,1.8vh,16px)] flex flex-wrap gap-2">
              <button className="btn btn-primary" onClick={() => answer('ready')}>
                I'm ready <ArrowRight size={14} />
              </button>
              <button className="btn" onClick={() => answer('procrastinating')}>
                I'm procrastinating
              </button>
              <button className="btn btn-ghost" onClick={() => answer('help')}>
                I need help starting
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {briefing === 'procrastinating' && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#F59E0B]/25 bg-[#F59E0B]/8 p-4">
          <TriangleAlert size={16} className="mt-0.5 shrink-0 text-[#F59E0B]" />
          <p className="text-[13px] text-[#FDE68A]">
            Plan rewritten. Your first mission is now a 10-minute entry task — the only goal is to start. No lecture attached.
          </p>
        </div>
      )}

      <div className="grid min-h-0 gap-[var(--grid-gap)] lg:flex-1 lg:grid-cols-[1.55fr_1fr]">
        <div className="flex min-h-0 flex-col gap-[var(--grid-gap)]">
          <Panel
            className="missions-panel shrink-0"
            title="Today's missions"
            action={<span className="text-[11px] text-dim">{verified}/{dayMissions.length} verified</span>}
          >
            <div className="space-y-2.5">
              {dayMissions.length === 0 && (
                <p className="py-6 text-center text-sm text-dim">No plan yet for today. Open Goals to set one.</p>
              )}
              {dayMissions.map((m, i) => {
                const isVerified = m.state === 'verified'
                return (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`mission-card group relative overflow-hidden rounded-2xl border p-4 transition ${
                      isVerified
                        ? 'border-[#34D399]/25 bg-[#34D399]/6'
                        : 'border-white/8 bg-white/2 hover:border-white/16'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-dim">{String(i + 1).padStart(2, '0')}</span>
                          <h3 className="truncate text-[14px] font-medium">{m.title}</h3>
                        </div>
                        <p className="mt-1 truncate text-[11.5px] text-dim">{m.detail}</p>
                        <div className="mission-meta mt-2.5 flex flex-wrap items-center gap-1.5">
                          <Badge tone="neutral">
                            <Clock size={11} /> {m.minutes} min
                          </Badge>
                          <Badge tone={isVerified ? 'good' : 'info'}>
                            <ShieldCheck size={11} /> {m.proof.replace('Gate · ', '')}
                          </Badge>
                          {m.gap && <Badge tone="warn">gap carried</Badge>}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        {isVerified ? (
                          <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#34D399]">
                            <CheckCircle2 size={15} /> verified
                          </span>
                        ) : (
                          <>
                            <button className="btn btn-sm" onClick={() => { startMission(m.id); go('focus:' + m.id) }}>
                              <PlayCircle size={13} /> Focus
                            </button>
                            <button className="btn btn-sm btn-primary" onClick={() => setGate(m)}>
                              Prove it
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    {m.gap && !isVerified && (
                      <p className="mt-2.5 rounded-lg border border-[#F59E0B]/20 bg-[#F59E0B]/8 px-2.5 py-1.5 text-[11px] text-[#FDE68A]">
                        {m.gap}
                      </p>
                    )}
                  </motion.div>
                )
              })}
            </div>
          </Panel>

          {overdue.length > 0 && (
            <Panel title="Carried over" action={<span className="text-[11px] text-dim">not verified — still owed</span>}>
              <div className="space-y-1.5">
                {overdue.map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-xl border border-white/6 px-3 py-2">
                    <span className="truncate text-[12.5px] text-muted">{m.title}</span>
                    <span className="text-[11px] text-dim">{m.date}</span>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          <div className="grid flex-1 gap-[var(--grid-gap)] sm:grid-cols-2 lg:max-h-[230px]">
            <Panel title="Evening tribunal" action={<span className="text-[11px] text-dim">{tribunalReady ? 'open' : 'after 18:00'}</span>}>
              <div className="flex items-center gap-4">
                <Ring value={pct} size={92} stroke={8} color={pct >= 80 ? '#34D399' : pct >= 50 ? '#38E1FF' : '#FB7185'}>
                  <span className="font-display text-xl font-semibold tnum">{pct}%</span>
                </Ring>
                <div className="min-w-0 text-[12px] text-muted">
                  <p>
                    {verified} of {dayMissions.length} verified
                  </p>
                  <p className="mt-1 text-dim">{focusToday} focused minutes</p>
                  <button className="btn btn-sm mt-3" onClick={() => setTribunal(true)} disabled={!tribunalReady}>
                    {dayMissions.every((m) => m.state === 'verified') && dayMissions.length > 0 ? 'Close the day' : 'Review the day'}
                  </button>
                </div>
              </div>
            </Panel>

            <Panel title="Learning journal" action={<span className="text-[11px] text-dim">{journalDone ? 'written' : 'not yet'}</span>}>
              <p className="text-[12.5px] leading-relaxed text-muted">
                Five questions, one line each. This is what lets the plan adjust to you instead of the other way round.
              </p>
              <button className="btn btn-sm mt-4" onClick={() => go('journal')}>
                {journalDone ? 'Edit tonight’s entry' : 'Write tonight’s entry'} <ArrowRight size={13} />
              </button>
            </Panel>
          </div>
        </div>

        <div className="flex min-h-0 flex-col gap-[var(--grid-gap)]">
          <Panel
            title="The Citadel"
            pad={false}
            className="citadel-panel flex min-h-[176px] flex-1 flex-col overflow-hidden lg:max-h-[440px]"
            action={<span className="mr-5 mt-4 text-[11px] text-dim">{metrics.totalVerified} verified</span>}
          >
            <div className="min-h-0 flex-1">
              <Citadel verified={metrics.totalVerified} failures={failures} fill />
            </div>
            <p className="shrink-0 px-[var(--panel-pad)] pt-1 pb-[var(--panel-pad)] text-[11.5px] leading-relaxed text-dim">
              Every verified mission adds a floor. Missed days leave cracks in it.
            </p>
          </Panel>

          <Panel title="Signal">
            <div className="signal-stats grid grid-cols-2 gap-4">
              <div>
                <p className="text-[10.5px] tracking-[0.1em] text-dim uppercase">Focus hours</p>
                <p className="mt-1 font-display text-xl font-semibold tnum">{(metrics.focusMinutes / 60).toFixed(1)}<span className="ml-1 text-[11px] text-muted">h</span></p>
              </div>
              <div>
                <p className="text-[10.5px] tracking-[0.1em] text-dim uppercase">Completion</p>
                <p className="mt-1 font-display text-xl font-semibold tnum">{metrics.completion}<span className="ml-1 text-[11px] text-muted">%</span></p>
              </div>
              <div>
                <p className="text-[10.5px] tracking-[0.1em] text-dim uppercase">Distraction</p>
                <p className={`mt-1 font-display text-xl font-semibold tnum ${metrics.distraction > 25 ? 'text-[#F59E0B]' : 'text-white'}`}>{metrics.distraction}<span className="ml-1 text-[11px] text-muted">%</span></p>
              </div>
              <div>
                <p className="text-[10.5px] tracking-[0.1em] text-dim uppercase">Knowledge</p>
                <p className="mt-1 font-display text-xl font-semibold tnum">{metrics.knowledge}<span className="ml-1 text-[11px] text-muted">/100</span></p>
              </div>
            </div>
            <div className="signal-spark mt-4">
              <Sparkline data={metrics.series.map((s) => s.minutes)} height={52} />
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-dim">
              <span>14 days ago</span>
              <span>today</span>
            </div>
          </Panel>

          <Panel title="The rule" className="rule-panel" pad>
            <div className="flex items-start gap-3">
              <Sparkles size={15} className="mt-0.5 shrink-0 text-[#8B5CF6]" />
              <p className="text-[12px] leading-relaxed text-muted">
                Nothing counts until it is proven. No completion button exists in this app — a mission ends verified or it owes you another day.
              </p>
            </div>
          </Panel>
        </div>
      </div>

      {gate && <Gate mission={gate} onClose={() => setGate(null)} />}
      {tribunal && <Tribunal date={date} onClose={() => setTribunal(false)} go={go} />}
    </div>
  )
}
