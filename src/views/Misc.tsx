import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Eraser, Moon, RotateCcw, Save, ShieldCheck, TrendingUp } from 'lucide-react'
import { useMetrics, usePatterns, useStore } from '../store'
import { addDays, flatten, today } from '../lib/engine'
import { Badge, Bar, Empty, Panel, Ring, SectionTitle, Sparkline, Stat } from '../components/ui'
import { Constellation, MentorOrb } from '../three/Scenes'
import { SyncPanel } from '../components/SyncPanel'
import type { JournalEntry, Strictness } from '../lib/types'

/* --------------------------------------------------------------- Journal */

const FIELDS: { key: keyof Omit<JournalEntry, 'date'>; label: string; ph: string }[] = [
  { key: 'learned', label: 'What did you learn?', ph: 'One line — the idea, not the topic.' },
  { key: 'struggled', label: 'What did you struggle with?', ph: 'Name the exact step that resisted.' },
  { key: 'clicked', label: 'What finally clicked?', ph: 'The moment it made sense.' },
  { key: 'unfinished', label: 'What did you fail to finish?', ph: 'No softening — the truth helps the planner.' },
  { key: 'tomorrow', label: 'What changes tomorrow?', ph: 'One concrete adjustment.' },
]

export function Journal() {
  const { journal, saveJournal, settings } = useStore()
  const date = today()
  const existing = journal.find((j) => j.date === date)
  const [form, setForm] = useState<JournalEntry>(existing ?? { date, learned: '', struggled: '', clicked: '', unfinished: '', tomorrow: '' })
  const [saved, setSaved] = useState(!!existing)
  const history = [...journal].filter((j) => j.date !== date).sort((a, b) => (a.date < b.date ? 1 : -1))

  return (
    <div className="page-body">
      <SectionTitle sub="Five lines a night is what lets the plan adapt to you instead of the other way around.">Learning journal</SectionTitle>

      <div className="grid gap-[var(--grid-gap)] lg:grid-cols-[1.5fr_1fr]">
        <Panel>
          <div className="space-y-4">
            {FIELDS.map((f) => (
              <div key={f.key}>
                <label className="mb-1.5 block text-[11px] font-medium tracking-[0.1em] text-dim uppercase">{f.label}</label>
                <input
                  value={form[f.key]}
                  onChange={(e) => {
                    setForm({ ...form, [f.key]: e.target.value })
                    setSaved(false)
                  }}
                  placeholder={f.ph}
                  className="input"
                />
              </div>
            ))}
          </div>
          <div className="mt-5 flex items-center justify-between">
            <span className="text-[11px] text-dim">{new Date(date).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</span>
            <button
              className="btn btn-primary"
              onClick={() => {
                saveJournal(form)
                setSaved(true)
              }}
            >
              <Save size={14} /> {saved ? 'Saved' : 'Save entry'}
            </button>
          </div>
        </Panel>

        <div className="space-y-5">
          <Panel title="The 30-day verdict">
            <p className="text-[12.5px] leading-relaxed text-muted">
              After a month this answers one question plainly: are you improving, or only spending hours near a laptop? The answer is built from gates passed, retention and distraction — not from entries written.
            </p>
            <div className="mt-3 flex items-center gap-2 text-[11px] text-dim">
              <ShieldCheck size={12} /> {journal.length} entries recorded · {settings.name || 'you'}
            </div>
          </Panel>
          <Panel title="Earlier entries" pad={false}>
            {history.length === 0 ? (
              <p className="px-5 py-6 text-[12px] text-dim">Nothing before today.</p>
            ) : (
              <div className="divide-y divide-white/5">
                {history.slice(0, 12).map((j) => (
                  <div key={j.date} className="px-5 py-3">
                    <div className="text-[10.5px] tracking-[0.1em] text-dim uppercase">{j.date}</div>
                    <p className="mt-1 text-[12px] text-muted">{j.learned || '—'}</p>
                    <p className="mt-0.5 text-[11.5px] text-dim">{j.tomorrow}</p>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------- Analytics */

export function Analytics() {
  const { goals } = useStore()
  const m = useMetrics()
  const patterns = usePatterns()
  const goal = goals.find((g) => g.status === 'active')
  const concepts = goal ? flatten(goal).map((f) => ({ id: f.concept.id, name: f.concept.name, mastery: f.concept.mastery, tested: f.concept.tested })) : []
  const [picked, setPicked] = useState<string | null>(null)
  const pickedConcept = concepts.find((c) => c.id === picked)

  const week = m.series.slice(7)
  const review = useMemo(() => {
    const thisWeek = week.reduce((n, s) => n + s.minutes, 0)
    const lastWeek = m.series.slice(0, 7).reduce((n, s) => n + s.minutes, 0)
    const dir = thisWeek > lastWeek ? 'up' : thisWeek < lastWeek ? 'down' : 'flat'
    return {
      focus: `${Math.round(thisWeek / 60)}h focused this week against ${Math.round(lastWeek / 60)}h the week before — ${dir}.`,
      completion: `${m.completion}% of missions verified in the last fourteen days.`,
      knowledge: m.knowledge ? `Knowledge score ${m.knowledge}/100 across tested concepts.` : 'No concepts tested yet, so there is no knowledge score to defend.',
      verdict:
        m.completion >= 70 && m.distraction < 25
          ? 'The record says you are doing the work. Keep the plan, do not grow it.'
          : m.completion >= 40
            ? 'Half-honest. The plan is not the problem — the unverified missions are.'
            : 'The plan is currently bigger than the output. It gets smaller before it gets stricter.',
    }
  }, [m, week])

  return (
    <div className="page-body">
      <SectionTitle sub="Measured on proven learning, not time in a chair.">Analytics</SectionTitle>

      <div className="grid shrink-0 gap-[var(--grid-gap)] sm:grid-cols-2 lg:grid-cols-4">
        <Panel className="py-4"><Stat label="Focus hours" value={(m.focusMinutes / 60).toFixed(1)} unit="h" hint="genuine session time" /></Panel>
        <Panel className="py-4"><Stat label="Verified" value={m.completion} unit="%" hint={`${m.verified} of ${m.planned} in 14 days`} tone={m.completion >= 60 ? 'good' : m.completion >= 35 ? 'warn' : 'bad'} /></Panel>
        <Panel className="py-4"><Stat label="Consistency" value={m.consistency} unit="%" hint="days with verified work" tone={m.consistency >= 60 ? 'good' : 'warn'} /></Panel>
        <Panel className="py-4"><Stat label="Distraction" value={m.distraction} unit="%" hint="of total session time" tone={m.distraction > 25 ? 'warn' : 'good'} /></Panel>
      </div>

      <div className="grid shrink-0 gap-[var(--grid-gap)] lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Focus, last 14 days">
          <Sparkline data={m.series.map((s) => s.minutes)} height={132} />
          <div className="mt-2 flex justify-between text-[10px] text-dim">
            <span>{m.series[0]?.date}</span>
            <span>{m.series[m.series.length - 1]?.date}</span>
          </div>
          <div className="mt-3 grid gap-3 border-t border-white/6 pt-3 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex justify-between text-[11px] text-dim"><span>retention</span><span>{m.retention}%</span></div>
              <Bar value={m.retention} color="#8B5CF6" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[11px] text-dim"><span>knowledge</span><span>{m.knowledge}/100</span></div>
              <Bar value={m.knowledge} color="#34D399" />
            </div>
          </div>
        </Panel>

        <Panel title="Weekly review">
          <div className="space-y-2.5 text-[12.5px] leading-relaxed text-muted">
            <p>{review.focus}</p>
            <p>{review.completion}</p>
            <p>{review.knowledge}</p>
            <p className="rounded-xl border border-[#38E1FF]/20 bg-[#38E1FF]/6 p-3 text-[12.5px] text-white">{review.verdict}</p>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Badge tone={patterns.length ? 'warn' : 'good'}>
              <AlertTriangle size={11} /> {patterns.length} pattern{patterns.length === 1 ? '' : 's'}
            </Badge>
            <Badge tone="neutral"><TrendingUp size={11} /> {m.streak}d streak</Badge>
          </div>
        </Panel>
      </div>

      <Panel
        title="Knowledge constellation"
        pad={false}
        className="flex min-h-[220px] flex-1 flex-col overflow-hidden"
        action={<span className="mr-5 mt-4 text-[11px] text-dim">dim = untested · bright = proven</span>}
      >
        <div className="min-h-0 flex-1">
          <Constellation nodes={concepts} fill onPick={setPicked} />
        </div>
        <div className="shrink-0 border-t border-white/6 px-5 py-2.5 text-[11.5px] text-muted">
          {pickedConcept
            ? `${pickedConcept.name} — ${pickedConcept.tested ? `mastery ${Math.round(pickedConcept.mastery * 100)}%` : 'not tested yet'}`
            : 'Tap a node to inspect it.'}
        </div>
      </Panel>
    </div>
  )
}

/* --------------------------------------------------------- Accountability */

export function Accountability() {
  const { missions, reports, proofs } = useStore()
  const patterns = usePatterns()
  const missed = missions.filter((m) => m.state !== 'verified').sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 12)
  const failures = proofs.filter((p) => p.verdict === 'failed').slice().reverse().slice(0, 8)

  return (
    <div className="page-body">
      <SectionTitle sub="Where the plan and the record disagree. Every line here has dates behind it.">Accountability</SectionTitle>

      {patterns.length === 0 ? (
        <Panel>
          <div className="flex items-center gap-3">
            <MentorOrb size={44} />
            <p className="text-[12.5px] text-muted">No pattern worth naming yet. One missed day is life; three is a pattern, and I do not accuse you on the strength of one.</p>
          </div>
        </Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {patterns.map((p) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass p-5">
              <div className="flex items-center justify-between">
                <Badge tone={p.severity === 'high' ? 'bad' : 'warn'}>{p.kind}</Badge>
                <span className="text-[10.5px] text-dim">{p.firstSeen} → {p.lastSeen}</span>
              </div>
              <p className="mt-3 text-[13px] leading-relaxed">{p.line}</p>
              <p className="mt-2 text-[11.5px] text-dim">{p.evidence}</p>
            </motion.div>
          ))}
        </div>
      )}

      <div className="grid gap-[var(--grid-gap)] lg:grid-cols-2">
        <Panel title="Unverified missions" pad={false}>
          {missed.length === 0 ? (
            <p className="px-5 py-6 text-[12px] text-dim">Nothing owed.</p>
          ) : (
            <div className="divide-y divide-white/5">
              {missed.map((m) => (
                <div key={m.id} className="flex items-center gap-3 px-5 py-2.5">
                  <span className="font-mono text-[10.5px] text-dim">{m.date}</span>
                  <span className="min-w-0 flex-1 truncate text-[12px] text-muted">{m.title}</span>
                  <Badge tone={m.attempts > 0 ? 'bad' : 'neutral'}>{m.attempts > 0 ? `${m.attempts} failed attempt${m.attempts > 1 ? 's' : ''}` : 'not started'}</Badge>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Failed gates" pad={false}>
          {failures.length === 0 ? (
            <p className="px-5 py-6 text-[12px] text-dim">No failures recorded.</p>
          ) : (
            <div className="divide-y divide-white/5">
              {failures.map((p) => (
                <div key={p.id} className="px-5 py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-[#FB7185]">{p.kind} gate</span>
                    <span className="text-[10.5px] text-dim">{p.at.slice(0, 10)}</span>
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-dim">{p.gap ?? 'No gap recorded.'}</p>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Tribunal decisions" pad={false}>
        {reports.length === 0 ? (
          <p className="px-5 py-6 text-[12px] text-dim">No day has been closed with a decision yet.</p>
        ) : (
          <div className="divide-y divide-white/5">
            {[...reports].reverse().map((r) => (
              <div key={r.date} className="flex items-start gap-3 px-5 py-3">
                <span className="font-mono text-[10.5px] text-dim">{r.date}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-[12px]">
                    {r.pct}% verified · {r.verified}/{r.planned} ·{' '}
                    <span className="text-[#38E1FF]">{r.action === 'essential' ? 'cut to essential' : r.action === 'reschedule' ? 'rescheduled' : r.action === 'declare' ? 'declared unsuccessful' : 'closed'}</span>
                  </div>
                  {r.explanation && <p className="mt-0.5 text-[11.5px] text-dim">“{r.explanation}”</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="The rules I am not allowed to break">
        <div className="grid gap-2.5 text-[12px] leading-relaxed text-muted sm:grid-cols-2">
          {[
            'No punishment for sleeping. Past bedtime, the app goes quiet.',
            'Two failed days in a row force a lighter plan, not a harsher speech.',
            'Consistency is a rolling rate, so one bad day cannot erase a good month.',
            'A pattern needs three dated observations before it is ever spoken.',
            'No metric rewards time spent over learning proven.',
          ].map((r) => (
            <p key={r} className="flex items-start gap-2">
              <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#34D399]" />
              {r}
            </p>
          ))}
        </div>
      </Panel>
    </div>
  )
}

/* -------------------------------------------------------------- Settings */

export function SettingsView() {
  const { settings, updateSettings, reset, startFreshFromToday, missions, proofs, sessions, sync } = useStore()
  const [confirm, setConfirm] = useState(false)

  return (
    <div className="page-body">
      <SectionTitle sub="The app holds itself to these, and you to them.">Settings</SectionTitle>

      <SyncPanel />

      <div className="grid items-start gap-[var(--grid-gap)] md:grid-cols-2 xl:grid-cols-3">
      <div className="flex flex-col gap-[var(--grid-gap)]">
        <Panel title="You">
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[10.5px] tracking-[0.1em] text-dim uppercase">Name</label>
              <input value={settings.name} onChange={(e) => updateSettings({ name: e.target.value })} className="input" />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] tracking-[0.1em] text-dim uppercase">Goal</label>
              <textarea value={settings.goalText} onChange={(e) => updateSettings({ goalText: e.target.value })} rows={2} className="input resize-none" />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-2 text-[10.5px] tracking-[0.1em] text-dim uppercase"><Moon size={12} /> Bedtime</label>
              <input type="time" value={settings.bedtime} onChange={(e) => updateSettings({ bedtime: e.target.value })} className="input" />
              <p className="mt-1 text-[10.5px] leading-snug text-dim">After this the tribunal offers no new work — the day is closed, not extended.</p>
            </div>
          </div>
        </Panel>

      </div>

      <div className="flex flex-col gap-[var(--grid-gap)]">
        <Panel title="Strictness">
          <div className="space-y-1.5">
            {([
              { id: 'coach' as Strictness, t: 'Coach', d: 'Firm but warm. Names the gap without the shame.' },
              { id: 'mentor' as Strictness, t: 'Mentor', d: 'Expects the work, refuses the excuse. Default.' },
              { id: 'sergeant' as Strictness, t: 'Drill sergeant', d: 'Evidence only. No comfort, no negotiation.' },
            ]).map((o) => (
              <button
                key={o.id}
                onClick={() => updateSettings({ strictness: o.id })}
                className={`w-full rounded-xl border p-2.5 text-left transition ${
                  settings.strictness === o.id ? 'border-[#38E1FF]/50 bg-[#38E1FF]/8' : 'border-white/8 bg-white/2 hover:border-white/18'
                }`}
              >
                <div className="text-[12.5px] font-medium">{o.t}</div>
                <div className="text-[11px] leading-snug text-dim">{o.d}</div>
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-white/8 p-2.5">
            <div>
              <div className="text-[12.5px] font-medium">Lite mode</div>
              <div className="text-[10.5px] leading-snug text-dim">Replaces the 3D scenes with flat visuals. Never let the Citadel delay the work.</div>
            </div>
            <button
              onClick={() => updateSettings({ lite: !settings.lite })}
              className={`h-6 w-11 rounded-full p-0.5 transition ${settings.lite ? 'bg-[#38E1FF]' : 'bg-white/15'}`}
            >
              <span className={`block h-5 w-5 rounded-full bg-white transition ${settings.lite ? 'translate-x-5' : ''}`} />
            </button>
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-[var(--grid-gap)]">
        <Panel title="Honest limits of this build">
          <div className="space-y-1.5 text-[11px] leading-snug text-muted">
            <p>· The Mentor here is a deterministic engine over your own record and the curriculum — connect a model key to run the same prompts live.</p>
            <p>· A browser cannot see or block your phone. Device-level monitoring and restrictions need the Android companion.</p>
            <p>· Data lives in this browser. Sign in with an email account and it also goes to your own row in the project's Postgres — one row per person, readable only by its owner.</p>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone="info">prototype</Badge>
            <Badge tone="neutral">no telemetry</Badge>
            <Badge tone="neutral">{sync.userId ? 'email account' : 'no account'}</Badge>
          </div>
        </Panel>

        <Panel title="Data">
          <div className="space-y-2.5">
            <p className="text-[11.5px] leading-snug text-muted">
              {missions.length} missions · {proofs.length} proofs · {sessions.length} sessions.{' '}
              {sync.userId ? 'Synced to your account.' : 'Stored on this device only.'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button className="btn btn-sm" onClick={startFreshFromToday} title="Clears everything dated before today — streak, proofs, journal — and keeps your goal and today's plan.">
                <Eraser size={13} /> Start fresh from today
              </button>
              {!confirm ? (
                <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(true)}>
                  <RotateCcw size={14} /> Reset everything
                </button>
              ) : (
                <>
                  <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(false)}>Keep my data</button>
                  <button className="btn btn-sm" onClick={reset}>Yes, wipe it</button>
                </>
              )}
            </div>
          </div>
        </Panel>
      </div>
      </div>
    </div>
  )
}
