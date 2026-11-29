import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, Pause, Play, ShieldCheck, Square, Timer } from 'lucide-react'
import { useStore } from '../store'
import { useCompact } from '../lib/useViewport'
import { Badge, Panel, Ring } from '../components/ui'
import { MentorOrb } from '../three/Scenes'
import { Gate } from '../components/Gate'
import { today, uid } from '../lib/engine'
import type { Mission, Session } from '../lib/types'

const CHECKINS = [
  'What did you just finish? One sentence.',
  'What is the next concrete step — the next 5 minutes?',
  'What are you stuck on, specifically?',
  'Name the last thing that actually entered your head.',
]

export function FocusRoom({ initial, go }: { initial?: string; go: (v: string) => void }) {
  const { missions, logSession, startMission } = useStore()
  const compact = useCompact()
  const open = missions.filter((m) => m.date === today() && m.state !== 'verified')
  const [missionId, setMissionId] = useState<string | null>(initial ?? open[0]?.id ?? null)
  const mission = missions.find((m) => m.id === missionId) as Mission | undefined
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [interruptions, setInterruptions] = useState(0)
  const [distracted, setDistracted] = useState(0)
  const [hiddenAt, setHiddenAt] = useState<number | null>(null)
  const [checkin, setCheckin] = useState<string | null>(null)
  const [answers, setAnswers] = useState<{ q: string; a: string; at: string }[]>([])
  const [answer, setAnswer] = useState('')
  const [gate, setGate] = useState(false)
  const [saved, setSaved] = useState<Session | null>(null)
  const nextCheck = useRef(240)

  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(t)
  }, [running])

  useEffect(() => {
    if (!running) return
    if (elapsed > 0 && elapsed % 15 === 0 && elapsed >= nextCheck.current && !checkin) {
      nextCheck.current = elapsed + 240 + Math.random() * 120
      setCheckin(CHECKINS[Math.floor(Math.random() * CHECKINS.length)])
    }
  }, [elapsed, running, checkin])

  useEffect(() => {
    const onVis = () => {
      if (!running) return
      if (document.hidden) {
        setInterruptions((i) => i + 1)
        setHiddenAt(Date.now())
      } else if (hiddenAt) {
        setDistracted((d) => d + Math.round((Date.now() - hiddenAt) / 1000))
        setHiddenAt(null)
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [running, hiddenAt])

  const target = (mission?.minutes ?? 45) * 60
  const pct = Math.min(100, (elapsed / target) * 100)
  const flagged = elapsed > 0 && elapsed < (mission?.minutes ?? 45) * 60 * 0.3 && elapsed < 480
  const focus = Math.max(0, elapsed - distracted)

  const begin = () => {
    if (!mission) return
    startMission(mission.id)
    setRunning(true)
    setElapsed(0)
    setInterruptions(0)
    setDistracted(0)
    nextCheck.current = 240
  }

  const finish = () => {
    if (!mission) return
    const s: Session = {
      id: uid('sess'),
      missionId: mission.id,
      startedAt: new Date(Date.now() - elapsed * 1000).toISOString(),
      endedAt: new Date().toISOString(),
      focusSec: focus,
      distractionSec: distracted,
      interruptions,
      checkins: answers,
      flagged: flagged || interruptions > Math.max(3, Math.floor(elapsed / 900)),
    }
    logSession(s)
    setSaved(s)
    setRunning(false)
    setGate(true)
  }

  const submitCheckin = () => {
    if (!checkin) return
    setAnswers((a) => [...a, { q: checkin, a: answer, at: new Date().toISOString() }])
    setCheckin(null)
    setAnswer('')
  }

  const mmss = useMemo(() => {
    const m = Math.floor(elapsed / 60)
    const s = elapsed % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }, [elapsed])

  return (
    <div className="page-body">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium tracking-[0.16em] text-dim uppercase">Focus room</p>
          <h1 className="page-title mt-1 font-display font-semibold tracking-tight">Nothing here but the work.</h1>
        </div>
        {mission && <Badge tone="info"><ShieldCheck size={12} /> {mission.proof.replace('Gate · ', '')}</Badge>}
      </header>

      {!mission ? (
        <Panel>
          <p className="py-10 text-center text-sm text-dim">Every mission today is verified. Nothing left to focus on.</p>
        </Panel>
      ) : (
        <div className="grid min-h-0 flex-1 gap-[var(--grid-gap)] lg:grid-cols-[1.4fr_1fr]">
          <Panel className="relative overflow-hidden" pad={false}>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(400px_180px_at_50%_0%,rgba(56,225,255,0.13),transparent)]" />
            <div className="relative flex h-full flex-col items-center justify-center px-6 py-8">
              <select
                value={mission.id}
                onChange={(e) => setMissionId(e.target.value)}
                disabled={running}
                className="mb-7 max-w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12.5px] text-muted outline-none"
              >
                {open.map((m) => (
                  <option key={m.id} value={m.id} className="bg-[#0b1020]">
                    {m.title} · {m.minutes} min
                  </option>
                ))}
              </select>

              <Ring value={pct} size={compact ? 196 : 230} stroke={6} color={running ? '#38E1FF' : '#3d4a60'}>
                <div className="text-center">
                  <div className="font-mono text-[42px] leading-none font-medium tnum tracking-tight">{mmss}</div>
                  <div className="mt-2 text-[10.5px] tracking-[0.16em] text-dim uppercase">
                    {running ? 'session live' : elapsed ? 'paused' : `target ${mission.minutes} min`}
                  </div>
                </div>
              </Ring>

              <div className="mt-7 flex items-center gap-2">
                {!running && elapsed === 0 && (
                  <button className="btn btn-primary px-6" onClick={begin}>
                    <Play size={15} /> Start the session
                  </button>
                )}
                {running && (
                  <button className="btn" onClick={() => setRunning(false)}>
                    <Pause size={14} /> Pause
                  </button>
                )}
                {!running && elapsed > 0 && (
                  <button className="btn" onClick={() => setRunning(true)}>
                    <Play size={14} /> Resume
                  </button>
                )}
                {elapsed > 0 && (
                  <button className="btn btn-primary" onClick={finish}>
                    <Square size={13} /> End & prove
                  </button>
                )}
              </div>

              <div className="mt-8 grid w-full max-w-md grid-cols-3 gap-2">
                {[
                  { k: 'Focus', v: `${Math.floor(focus / 60)}m` },
                  { k: 'Distraction', v: `${Math.floor(distracted / 60)}m` },
                  { k: 'Interruptions', v: interruptions },
                ].map((s) => (
                  <div key={s.k} className="rounded-xl border border-white/8 bg-white/2 px-3 py-2.5 text-center">
                    <div className="text-[10px] tracking-[0.1em] text-dim uppercase">{s.k}</div>
                    <div className="mt-1 font-display text-[15px] font-semibold tnum">{s.v}</div>
                  </div>
                ))}
              </div>

              {flagged && (
                <p className="mt-4 rounded-lg border border-[#F59E0B]/25 bg-[#F59E0B]/8 px-3 py-2 text-[11px] text-[#FDE68A]">
                  This session is short for the work claimed. Extra proof will be required at the Gate.
                </p>
              )}
            </div>
          </Panel>

          <div className="space-y-5">
            <Panel title="Accountability check-ins" action={<span className="text-[11px] text-dim">{answers.length} answered</span>}>
              {answers.length === 0 && <p className="text-[12.5px] leading-relaxed text-muted">A question arrives at a random moment. Answering it keeps the session clean; skipping it counts as an interruption.</p>}
              <div className="space-y-2">
                {answers.map((a, i) => (
                  <div key={i} className="rounded-xl border border-white/8 bg-white/2 p-2.5">
                    <p className="text-[11px] text-dim">{a.q}</p>
                    <p className="mt-1 text-[12.5px]">{a.a || '— skipped'}</p>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="Rules of the room">
              <ul className="space-y-2 text-[12px] leading-relaxed text-muted">
                <li className="flex gap-2"><span className="text-[#38E1FF]">·</span> Leaving this tab is recorded as an interruption.</li>
                <li className="flex gap-2"><span className="text-[#38E1FF]">·</span> Ending early is allowed. Faking the work is not.</li>
                <li className="flex gap-2"><span className="text-[#38E1FF]">·</span> This room sees the browser only. It cannot see your phone — that needs the Android companion.</li>
              </ul>
            </Panel>

            <div className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/2 p-4">
              <MentorOrb state={running ? 'calm' : 'idle'} size={44} />
              <p className="text-[12px] leading-relaxed text-muted">
                {running ? 'I am watching the clock, not you. Finish the thought you are in.' : 'Start when you are ready. The first two minutes are the whole fight.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {checkin && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#03060d]/85 p-4 backdrop-blur-md">
          <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="glass w-full max-w-md p-6">
            <Badge tone="warn">Accountability check-in</Badge>
            <h3 className="mt-3 font-display text-[17px] font-medium">{checkin}</h3>
            <input autoFocus value={answer} onChange={(e) => setAnswer(e.target.value)} className="input mt-4" placeholder="One line. Honest is faster." onKeyDown={(e) => e.key === 'Enter' && submitCheckin()} />
            <div className="mt-4 flex justify-end gap-2">
              <button className="btn btn-ghost" onClick={() => { setCheckin(null); setInterruptions((i) => i + 1) }}>
                Skip (counts as interruption)
              </button>
              <button className="btn btn-primary" onClick={submitCheckin} disabled={!answer.trim()}>
                <CheckCircle2 size={14} /> Answer
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {saved && !gate && (
        <div className="sr-only">Session saved</div>
      )}

      {gate && mission && (
        <Gate
          mission={mission}
          onClose={() => {
            setGate(false)
            setSaved(null)
            setElapsed(0)
            go('today')
          }}
        />
      )}

      {!mission && (
        <button className="btn btn-ghost" onClick={() => go('today')}>
          <Timer size={14} /> Back to today
        </button>
      )}
    </div>
  )
}
