import { useState } from 'react'
import { motion } from 'framer-motion'
import { ChevronDown, Plus, Target } from 'lucide-react'
import { useStore } from '../store'
import { flatten, goalProgress } from '../lib/engine'
import { Badge, Bar, Panel, Ring, SectionTitle } from '../components/ui'

export function Goals() {
  const { goals, addGoal, settings } = useStore()
  const [open, setOpen] = useState<string | null>(goals[0]?.phases[0]?.id ?? null)
  const [adding, setAdding] = useState(false)
  const [text, setText] = useState('')
  const [hours, setHours] = useState(settings.hoursPerWeek)

  return (
    <div className="page-body">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionTitle sub="One goal at a time. The plan is generated from it, and it adjusts when reality disagrees.">
          Goals
        </SectionTitle>
        <button className="btn" onClick={() => setAdding((a) => !a)}>
          <Plus size={14} /> New goal
        </button>
      </div>

      {adding && (
        <Panel>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="What do you want to get good at?" className="input flex-1" />
            <input type="number" min={2} max={40} value={hours} onChange={(e) => setHours(+e.target.value)} className="input sm:w-28" />
            <button
              className="btn btn-primary"
              disabled={text.trim().length < 5}
              onClick={() => {
                addGoal(text.trim(), hours)
                setText('')
                setAdding(false)
              }}
            >
              Generate roadmap
            </button>
          </div>
        </Panel>
      )}

      {goals.map((g) => {
        const p = goalProgress(g)
        const flat = flatten(g)
        return (
          <Panel key={g.id} pad={false} className="overflow-hidden">
            <div className="flex flex-col gap-5 border-b border-white/6 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <Ring value={p.pct} size={76} stroke={7} color="#38E1FF">
                  <span className="font-display text-[15px] font-semibold tnum">{p.pct}%</span>
                </Ring>
                <div>
                  <div className="flex items-center gap-2">
                    <Target size={14} className="text-[#38E1FF]" />
                    <h2 className="font-display text-[17px] font-semibold tracking-tight">{g.title}</h2>
                  </div>
                  <p className="mt-1 text-[12px] text-muted">
                    {p.verified} of {p.concepts} concepts proven · {g.hoursPerWeek} h/week · {p.hours} h of curriculum
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone={p.pct > 60 ? 'good' : p.pct > 25 ? 'info' : 'warn'}>
                      {p.pct > 60 ? 'on pace' : p.pct > 25 ? 'building' : 'early'}
                    </Badge>
                    <Badge tone="neutral">{g.phases.length} phases</Badge>
                    <Badge tone="neutral">{flat.filter((f) => f.concept.tested > 0).length} tested</Badge>
                  </div>
                </div>
              </div>
              <div className="sm:w-64">
                <div className="mb-1.5 flex justify-between text-[10.5px] text-dim">
                  <span>curriculum covered</span>
                  <span>{p.pct}%</span>
                </div>
                <Bar value={p.pct} />
              </div>
            </div>

            <div className="divide-y divide-white/5">
              {g.phases.map((ph, pi) => {
                const phConcepts = ph.topics.flatMap((t) => t.concepts)
                const done = phConcepts.filter((c) => c.mastery >= 0.8).length
                const pct = Math.round((done / Math.max(phConcepts.length, 1)) * 100)
                const isOpen = open === ph.id
                return (
                  <div key={ph.id}>
                    <button onClick={() => setOpen(isOpen ? null : ph.id)} className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition hover:bg-white/2">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/12 font-mono text-[10.5px] text-muted">
                        {pi + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[13px] font-medium">{ph.title}</span>
                          <span className="text-[11px] text-dim">· {ph.subtitle}</span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="w-28"><Bar value={pct} height={4} color={pct >= 80 ? '#34D399' : '#38E1FF'} /></div>
                          <span className="text-[10.5px] text-dim">{done}/{phConcepts.length} · {ph.hours}h</span>
                        </div>
                      </div>
                      <ChevronDown size={15} className={`shrink-0 text-dim transition ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="overflow-hidden bg-black/15">
                        <div className="space-y-3 px-5 pt-1 pb-4 pl-16">
                          {ph.topics.map((t) => (
                            <div key={t.id}>
                              <div className="flex items-center gap-2">
                                <span className="text-[12px] font-medium text-white/90">{t.title}</span>
                                <span className="text-[10.5px] text-dim">{t.hours}h · {t.kind}</span>
                              </div>
                              <div className="mt-1.5 grid gap-1 sm:grid-cols-2">
                                {t.concepts.map((c) => (
                                  <div key={c.id} className="flex items-start gap-2 rounded-lg border border-white/6 px-2.5 py-1.5">
                                    <span
                                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                                        c.mastery >= 0.8 ? 'bg-[#34D399]' : c.mastery >= 0.4 ? 'bg-[#38E1FF]' : c.tested ? 'bg-[#F59E0B]' : 'bg-white/20'
                                      }`}
                                    />
                                    <div className="min-w-0">
                                      <div className="truncate text-[11.5px] text-white/85">{c.name}</div>
                                      <div className="truncate text-[10px] text-dim">
                                        {c.tested === 0 ? 'not tested' : `mastery ${Math.round(c.mastery * 100)}%`}
                                        {c.nextTest ? ` · next ${c.nextTest}` : ''}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </div>
                )
              })}
            </div>
          </Panel>
        )
      })}
    </div>
  )
}
