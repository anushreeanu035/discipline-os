import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Archive, Brain, CheckCircle2, ChevronRight, Clock, FileCheck2, RefreshCw, ShieldCheck, XCircle } from 'lucide-react'
import { useStore } from '../store'
import { addDays, flatten, makeMission, today } from '../lib/engine'
import { Badge, Bar, Empty, Panel, Segmented, SectionTitle } from '../components/ui'
import { Gate } from '../components/Gate'
import type { Mission } from '../lib/types'

/* -------------------------------------------------------------- Missions */

export function Missions({ go }: { go: (v: string) => void }) {
  const { missions, startMission, setTribunal } = useStore()
  const [filter, setFilter] = useState<'today' | 'open' | 'verified' | 'all'>('today')
  const [gate, setGate] = useState<Mission | null>(null)
  const date = today()

  const list = useMemo(() => {
    const sorted = [...missions].sort((a, b) => (a.date < b.date ? 1 : -1))
    if (filter === 'today') return sorted.filter((m) => m.date === date)
    if (filter === 'open') return sorted.filter((m) => m.state !== 'verified')
    if (filter === 'verified') return sorted.filter((m) => m.state === 'verified')
    return sorted
  }, [missions, filter, date])

  const grouped = useMemo(() => {
    const map = new Map<string, Mission[]>()
    list.forEach((m) => map.set(m.date, [...(map.get(m.date) ?? []), m]))
    return [...map.entries()].slice(0, filter === 'today' ? 1 : 14)
  }, [list, filter])

  return (
    <div className="page-body">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionTitle sub="A mission ends in one of two ways: verified with proof, or carried to another day.">Missions</SectionTitle>
        <Segmented
          size="sm"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'today', label: 'Today' },
            { value: 'open', label: 'Open' },
            { value: 'verified', label: 'Verified' },
            { value: 'all', label: 'All' },
          ]}
        />
      </div>

      {grouped.length === 0 && <Empty title="Nothing here yet" hint="Missions appear each morning from your roadmap." />}

      {grouped.map(([d, ms]) => (
        <Panel key={d} title={d === date ? 'Today' : d} action={<span className="text-[11px] text-dim">{ms.filter((m) => m.state === 'verified').length}/{ms.length} verified</span>} pad={false}>
          <div className="divide-y divide-white/5">
            {ms.map((m) => (
              <div key={m.id} className="flex items-center gap-3 px-5 py-3">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${m.state === 'verified' ? 'bg-[#34D399]/12 text-[#34D399]' : 'bg-white/5 text-dim'}`}>
                  {m.state === 'verified' ? <CheckCircle2 size={14} /> : <Clock size={13} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-medium">{m.title}</div>
                  <div className="truncate text-[11px] text-dim">{m.detail} · {m.minutes} min</div>
                </div>
                <Badge tone={m.state === 'verified' ? 'good' : 'neutral'}>{m.proof.replace('Gate · ', '')}</Badge>
                {m.state !== 'verified' && (
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      className="btn btn-sm"
                      onClick={() => {
                        startMission(m.id)
                        go(`focus:${m.id}`)
                      }}
                    >
                      Start
                    </button>
                    <button className="btn btn-sm btn-primary" onClick={() => setGate(m)}>Prove</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Panel>
      ))}
      {gate && <Gate mission={gate} onClose={() => setGate(null)} />}
    </div>
  )
}

/* ----------------------------------------------------------- Assessments */

export function Assessments() {
  const { proofs, missions, goals } = useStore()
  const q = proofs.filter((p) => p.kind !== 'project').slice().reverse()
  const opinion = proofs.filter((p) => p.kind === 'project').length
  const passed = q.filter((p) => p.verdict !== 'failed').length

  return (
    <div className="page-body">
      <SectionTitle sub="Every gate you have faced, scored. Nothing is averaged away from here.">Assessments</SectionTitle>

      <div className="grid gap-4 sm:grid-cols-3">
        <Panel>
          <div className="text-[10.5px] tracking-[0.1em] text-dim uppercase">Gates faced</div>
          <div className="mt-1 font-display text-2xl font-semibold tnum">{q.length + opinion}</div>
          <div className="mt-1 text-[11px] text-dim">{passed} passed · {q.length - passed} failed</div>
        </Panel>
        <Panel>
          <div className="text-[10.5px] tracking-[0.1em] text-dim uppercase">Average score</div>
          <div className="mt-1 font-display text-2xl font-semibold tnum">
            {q.length ? Math.round(q.reduce((n, p) => n + p.score, 0) / q.length) : 0}
          </div>
          <div className="mt-1 text-[11px] text-dim">across all gates</div>
        </Panel>
        <Panel>
          <div className="text-[10.5px] tracking-[0.1em] text-dim uppercase">Concepts touched</div>
          <div className="mt-1 font-display text-2xl font-semibold tnum">
            {goals.flatMap((g) => flatten(g)).filter((f) => f.concept.tested > 0).length}
          </div>
          <div className="mt-1 text-[11px] text-dim">of {goals.flatMap((g) => flatten(g)).length} in the curriculum</div>
        </Panel>
      </div>

      <Panel title="Results" pad={false}>
        {q.length === 0 ? (
          <Empty title="No gates faced yet" hint="Open a mission and submit proof — the result appears here." />
        ) : (
          <div className="divide-y divide-white/5">
            {q.slice(0, 40).map((p) => {
              const m = missions.find((x) => x.id === p.missionId)
              return (
                <div key={p.id} className="flex items-center gap-3 px-5 py-3">
                  <span className={p.verdict === 'failed' ? 'text-[#FB7185]' : 'text-[#34D399]'}>
                    {p.verdict === 'failed' ? <XCircle size={15} /> : <CheckCircle2 size={15} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px]">{m?.title ?? 'Mission'}</div>
                    <div className="truncate text-[11px] text-dim">{p.summary}{p.gap ? ` · ${p.gap}` : ''}</div>
                  </div>
                  <span className="font-mono text-[11.5px] tnum text-muted">{p.score}</span>
                  <span className="hidden text-[10.5px] text-dim sm:block">{p.at.slice(0, 10)}</span>
                </div>
              )
            })}
          </div>
        )}
      </Panel>
    </div>
  )
}

/* -------------------------------------------------------------- Revision */

export function Revision() {
  const { goals, missions, addMission } = useStore()
  const goal = goals.find((g) => g.status === 'active')
  const [gate, setGate] = useState<Mission | null>(null)
  const [now] = useState(today())

  const all = goal ? flatten(goal).filter((f) => f.concept.tested > 0) : []
  const due = all.filter((f) => f.concept.nextTest && f.concept.nextTest <= now)
  const soon = all
    .filter((f) => f.concept.nextTest && f.concept.nextTest > now)
    .sort((a, b) => (a.concept.nextTest! < b.concept.nextTest! ? -1 : 1))

  const testNow = (f: (typeof all)[number]) => {
    const m = makeMission(f, goal!, now, 'revise', 20)
    m.title = `Recall · ${f.concept.name}`
    addMission(m)
    setGate(m)
  }

  return (
    <div className="page-body">
      <SectionTitle sub="Spacing decided by your own answers, not a fixed calendar. A failed recall shortens the interval.">Revision</SectionTitle>

      <div className="grid gap-[var(--grid-gap)] lg:grid-cols-2">
        <Panel title={`Due now · ${due.length}`}>
          {due.length === 0 ? (
            <Empty title="Nothing due" hint="Retention is currently ahead of forgetting." />
          ) : (
            <div className="space-y-2">
              {due.slice(0, 6).map((f) => (
                <div key={f.concept.id} className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/2 p-3">
                  <RefreshCw size={14} className="shrink-0 text-[#F59E0B]" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-medium">{f.concept.name}</div>
                    <div className="text-[10.5px] text-dim">due {f.concept.nextTest} · mastery {Math.round(f.concept.mastery * 100)}%</div>
                  </div>
                  <button className="btn btn-sm" onClick={() => testNow(f)}>Recall test</button>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Coming up">
          <div className="space-y-1.5">
            {soon.slice(0, 8).map((f) => (
              <div key={f.concept.id} className="flex items-center justify-between gap-3 rounded-lg px-1 py-1.5">
                <span className="truncate text-[12px] text-muted">{f.concept.name}</span>
                <span className="shrink-0 font-mono text-[10.5px] text-dim">{f.concept.nextTest}</span>
              </div>
            ))}
            {soon.length === 0 && <p className="text-[12px] text-dim">Nothing scheduled yet.</p>}
          </div>
        </Panel>
      </div>

      <Panel title="How the interval is set">
        <div className="grid gap-3 sm:grid-cols-4">
          {[
            { k: 'below 50%', v: '2 days' },
            { k: '50–70%', v: '7 days' },
            { k: '70–85%', v: '15 days' },
            { k: 'above 85%', v: '30 days' },
          ].map((x) => (
            <div key={x.k} className="rounded-xl border border-white/8 bg-white/2 p-3">
              <div className="text-[10.5px] tracking-[0.1em] text-dim uppercase">{x.k}</div>
              <div className="mt-1 font-display text-[15px] font-semibold">{x.v}</div>
            </div>
          ))}
        </div>
      </Panel>
      {gate && <Gate mission={gate} onClose={() => setGate(null)} />}
    </div>
  )
}

/* ---------------------------------------------------------------- Vault */

export function Evidence() {
  const { proofs, missions } = useStore()
  const [open, setOpen] = useState<string | null>(null)
  const list = [...proofs].reverse()

  return (
    <div className="page-body">
      <SectionTitle sub="The receipt for every claim. If it is not here, it did not happen.">Evidence vault</SectionTitle>
      {list.length === 0 ? (
        <Empty title="The vault is empty" hint="Every verified mission stores its proof here permanently." />
      ) : (
        <Panel pad={false}>
          <div className="divide-y divide-white/5">
            {list.slice(0, 80).map((p) => {
              const m = missions.find((x) => x.id === p.missionId)
              const isOpen = open === p.id
              return (
                <div key={p.id}>
                  <button onClick={() => setOpen(isOpen ? null : p.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-white/2">
                    <span className={p.verdict === 'failed' ? 'text-[#FB7185]' : 'text-[#34D399]'}>
                      <Archive size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12.5px]">{m?.title ?? p.kind}</div>
                      <div className="truncate text-[11px] text-dim">{p.summary}</div>
                    </div>
                    <Badge tone={p.verdict === 'failed' ? 'bad' : p.verdict === 'passed_with_notes' ? 'warn' : 'good'}>{p.verdict.replace('_', ' ')}</Badge>
                    <ChevronRight size={14} className={`shrink-0 text-dim transition ${isOpen ? 'rotate-90' : ''}`} />
                  </button>
                  {isOpen && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2 px-5 pb-4 pl-12">
                      <div className="grid gap-2 sm:grid-cols-3">
                        <div className="rounded-lg border border-white/8 p-2.5">
                          <div className="text-[10px] text-dim uppercase">kind</div>
                          <div className="text-[12px]">{p.kind}</div>
                        </div>
                        <div className="rounded-lg border border-white/8 p-2.5">
                          <div className="text-[10px] text-dim uppercase">score</div>
                          <div className="text-[12px] tnum">{p.score}</div>
                        </div>
                        <div className="rounded-lg border border-white/8 p-2.5">
                          <div className="text-[10px] text-dim uppercase">recorded</div>
                          <div className="text-[12px]">{p.at.slice(0, 16).replace('T', ' ')}</div>
                        </div>
                      </div>
                      {p.gap && <p className="rounded-lg border border-[#F59E0B]/25 bg-[#F59E0B]/8 p-2.5 text-[11.5px] text-[#FDE68A]">{p.gap}</p>}
                      {p.artifact && (
                        <pre className="scroll-area max-h-48 overflow-auto rounded-lg border border-white/8 bg-black/40 p-3 font-mono text-[11px] text-muted">{p.artifact}</pre>
                      )}
                    </motion.div>
                  )}
                </div>
              )
            })}
          </div>
        </Panel>
      )}
      <p className="flex items-center gap-2 text-[11px] text-dim">
        <ShieldCheck size={12} /> Proof is append-only: a later proof can supersede one, never quietly edit it.
      </p>
    </div>
  )
}

export function ConceptTable() {
  const { goals } = useStore()
  const all = goals.flatMap((g) => flatten(g))
  return (
    <Panel title="Mastery by concept">
      <div className="space-y-1.5">
        {all.slice(0, 12).map((f) => (
          <div key={f.concept.id}>
            <div className="mb-1 flex justify-between text-[11px]">
              <span className="truncate text-muted">{f.concept.name}</span>
              <span className="text-dim">{Math.round(f.concept.mastery * 100)}%</span>
            </div>
            <Bar value={f.concept.mastery * 100} height={4} color={f.concept.mastery >= 0.8 ? '#34D399' : '#38E1FF'} />
          </div>
        ))}
      </div>
    </Panel>
  )
}
