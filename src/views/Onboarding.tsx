import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, Moon, ShieldCheck } from 'lucide-react'
import { useStore } from '../store'
import { MentorOrb } from '../three/Scenes'
import { Logo } from '../components/Sidebar'
import { EmailForm } from '../components/SyncPanel'
import { loadSupabaseConfig, supabaseReady } from '../lib/supabase'
import type { Strictness } from '../lib/types'

const EXAMPLES = [
  'Become good at Data Structures and Algorithms',
  'Master RAG and agentic AI engineering',
  'Learn linear algebra and statistics properly',
  'Read and retain technical books',
]

const MODES: { id: Strictness; title: string; body: string }[] = [
  { id: 'coach', title: 'Coach', body: 'Firm but warm. Names the gap, never the shame.' },
  { id: 'mentor', title: 'Mentor', body: 'The default. Expects the work, refuses the excuse.' },
  { id: 'sergeant', title: 'Drill sergeant', body: 'Short sentences. Evidence only. No comfort.' },
]

export function Onboarding() {
  const onboard = useStore((s) => s.onboard)
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')
  const [hours, setHours] = useState(14)
  const [bedtime, setBedtime] = useState('23:00')
  const [strictness, setStrictness] = useState<Strictness>('mentor')
  const [demo, setDemo] = useState(false)
  const [signingIn, setSigningIn] = useState(false)
  const [accounts, setAccounts] = useState(() => supabaseReady())

  useEffect(() => {
    if (accounts) return
    let alive = true
    loadSupabaseConfig().then(() => alive && setAccounts(supabaseReady()))
    return () => {
      alive = false
    }
  }, [accounts])

  const canNext = step === 0 ? goal.trim().length > 6 : true

  return (
    <div className="app-vignette relative grid min-h-screen place-items-center overflow-y-auto bg-[#070a12] px-4 py-10">
      <div className="relative z-10 w-full max-w-[560px]">
        <div className="mb-7 flex items-center gap-3">
          <Logo size={38} />
          <div>
            <div className="font-display text-[15px] font-semibold tracking-tight">Discipline OS</div>
            <div className="text-[10px] tracking-[0.16em] text-dim uppercase">the app that doesn't believe you</div>
          </div>
        </div>

        <div className="glass p-6 sm:p-7">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div key="s0" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} className="space-y-5">
                <div className="flex items-center gap-4">
                  <MentorOrb size={54} />
                  <div>
                    <h1 className="font-display text-[21px] leading-tight font-semibold">What are we actually getting good at?</h1>
                    <p className="mt-1 text-[12.5px] text-muted">Write it the way you would say it. Any subject.</p>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-[10.5px] font-medium tracking-[0.12em] text-dim uppercase">Your name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Anushree" className="input" />
                </div>
                <div>
                  <label className="mb-1.5 block text-[10.5px] font-medium tracking-[0.12em] text-dim uppercase">The goal</label>
                  <textarea value={goal} onChange={(e) => setGoal(e.target.value)} rows={3} placeholder="I want to become genuinely good at…" className="input resize-none" />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {EXAMPLES.map((e) => (
                      <button key={e} onClick={() => setGoal(e)} className="chip hover:border-[#38E1FF]/40 hover:text-white">
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div key="s1" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} className="space-y-6">
                <div>
                  <h1 className="font-display text-[21px] font-semibold">How much time will you actually give it?</h1>
                  <p className="mt-1 text-[12.5px] text-muted">The plan is built from this number, not from ambition.</p>
                </div>
                <div>
                  <div className="mb-2 flex items-baseline justify-between">
                    <label className="text-[10.5px] font-medium tracking-[0.12em] text-dim uppercase">Hours per week</label>
                    <span className="font-display text-lg font-semibold tnum">{hours} h</span>
                  </div>
                  <input type="range" min={4} max={40} step={1} value={hours} onChange={(e) => setHours(+e.target.value)} className="w-full accent-[#38E1FF]" />
                  <div className="mt-1 flex justify-between text-[10px] text-dim">
                    <span>4 h</span>
                    <span>≈ {Math.round((hours / 7) * 60)} min a day</span>
                    <span>40 h</span>
                  </div>
                </div>
                <div>
                  <label className="mb-2 flex items-center gap-2 text-[10.5px] font-medium tracking-[0.12em] text-dim uppercase">
                    <Moon size={12} /> Bedtime — the app stops asking after this
                  </label>
                  <input type="time" value={bedtime} onChange={(e) => setBedtime(e.target.value)} className="input" />
                </div>
                <div>
                  <label className="mb-2 flex items-center gap-2 text-[10.5px] font-medium tracking-[0.12em] text-dim uppercase">
                    <ShieldCheck size={12} /> How strict
                  </label>
                  <div className="grid gap-1.5">
                    {MODES.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setStrictness(m.id)}
                        className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                          strictness === m.id ? 'border-[#38E1FF]/50 bg-[#38E1FF]/8' : 'border-white/8 bg-white/2 hover:border-white/18'
                        }`}
                      >
                        <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${strictness === m.id ? 'border-[#38E1FF] bg-[#38E1FF] text-[#04121a]' : 'border-white/25'}`}>
                          {strictness === m.id && <Check size={11} strokeWidth={3} />}
                        </span>
                        <span>
                          <span className="block text-[13px] font-medium">{m.title}</span>
                          <span className="text-[11.5px] text-dim">{m.body}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="s2" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} className="space-y-5">
                <div>
                  <h1 className="font-display text-[21px] font-semibold">One decision before we start</h1>
                  <p className="mt-1 text-[12.5px] text-muted">A clean record is honest but empty for a few days. The sample history shows you the whole machine today, marked as a sample everywhere it counts.</p>
                </div>
                <div className="grid gap-2">
                  <button
                    onClick={() => setDemo(false)}
                    className={`rounded-xl border p-4 text-left transition ${!demo ? 'border-[#38E1FF]/50 bg-[#38E1FF]/8' : 'border-white/8 bg-white/2 hover:border-white/18'}`}
                  >
                    <span className="text-[13.5px] font-medium">Start clean</span>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-dim">Your real record only. Day one with three missions and an empty tower.</p>
                  </button>
                  <button
                    onClick={() => setDemo(true)}
                    className={`rounded-xl border p-4 text-left transition ${demo ? 'border-[#38E1FF]/50 bg-[#38E1FF]/8' : 'border-white/8 bg-white/2 hover:border-white/18'}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[13.5px] font-medium">Start with 12 days of simulated history</span>
                      <span className="chip">demo</span>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-dim">
                      Illustrative sessions, proofs and one failed day, so the Citadel, analytics and pattern engine have something to show. Nothing here is yours — clear it any time in Settings → Reset everything.
                    </p>
                  </button>
                </div>
                <div className="rounded-xl border border-white/8 bg-white/2 p-3.5">
                  <p className="text-[11px] leading-relaxed text-dim">
                    Roadmap: {goal ? goal.slice(0, 70) : 'your goal'} · {hours} h/week · bedtime {bedtime} · {strictness} mode. Everything is stored on this device for the prototype.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-6 flex items-center justify-between">
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-[#38E1FF]' : 'w-1.5 bg-white/15'}`} />
              ))}
            </div>
            <div className="flex gap-2">
              {step > 0 && (
                <button className="btn btn-ghost" onClick={() => setStep(step - 1)}>
                  Back
                </button>
              )}
              {step < 2 ? (
                <button className="btn btn-primary" disabled={!canNext} onClick={() => setStep(step + 1)}>
                  Continue <ArrowRight size={14} />
                </button>
              ) : (
                <button
                  className="btn btn-primary"
                  onClick={() => onboard({ name: name.trim() || 'you', goal: goal.trim(), hoursPerWeek: hours, bedtime, strictness, demo })}
                >
                  Build my plan <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        {signingIn && accounts ? (
          <div className="glass mt-4 p-5">
            <EmailForm initialMode="signin" />
            <button className="mt-3 text-[11px] text-dim hover:text-muted hover:underline underline-offset-2" onClick={() => setSigningIn(false)}>
              Not now — start fresh on this device
            </button>
          </div>
        ) : (
          <p className="mt-4 text-center text-[10.5px] text-dim">
            Prototype runs on this device · no tracking · the Mentor is a deterministic engine until a model key is connected
          </p>
        )}

        {!signingIn && accounts && (
          <p className="mt-2 text-center text-[11px]">
            <button className="text-[#38E1FF] hover:underline underline-offset-2" onClick={() => setSigningIn(true)}>
              Already have a record on another device? Sign in
            </button>
          </p>
        )}
      </div>
    </div>
  )
}
