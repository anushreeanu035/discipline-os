import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowUp, BookOpen, BrainCircuit, Gavel, GraduationCap } from 'lucide-react'
import { useStore, useMetrics } from '../store'
import { flatten, mentorReply } from '../lib/engine'
import { Badge, Panel, Segmented } from '../components/ui'
import { MentorOrb } from '../three/Scenes'
import type { Mode } from '../lib/types'

const MODE_COPY: Record<Mode, { label: string; blurb: string }> = {
  teacher: { label: 'Teacher', blurb: 'Explains, builds up, checks the gap before moving on.' },
  examiner: { label: 'Examiner', blurb: 'Questions only. No answers until you have tried.' },
  sergeant: { label: 'Strict mentor', blurb: 'Names the excuse with the evidence. Demands a decision.' },
}

export function Teacher() {
  const { chat, sendChat, mode, setMode, goals } = useStore()
  const metrics = useMetrics()
  const goal = goals.find((g) => g.status === 'active')
  const [input, setInput] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chat.length])

  const send = (text?: string) => {
    const t = (text ?? input).trim()
    if (!t) return
    const reply = mentorReply(t, mode, goal, 'mentor', {
      verified: metrics.verified,
      planned: metrics.planned,
      focusMinutes: metrics.focusMinutes,
      streak: metrics.streak,
    })
    sendChat(t, mode, reply)
    setInput('')
  }

  const weak = goal
    ? flatten(goal)
        .filter((f) => f.concept.tested > 0)
        .sort((a, b) => a.concept.mastery - b.concept.mastery)
        .slice(0, 4)
    : []

  return (
    <div className="page-body">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium tracking-[0.16em] text-dim uppercase">AI teacher</p>
          <h1 className="page-title mt-1 font-display font-semibold tracking-tight">Three modes, one standard.</h1>
        </div>
        <Segmented
          value={mode}
          onChange={(m) => setMode(m)}
          options={[
            { value: 'teacher', label: 'Teacher', icon: <BookOpen size={12} /> },
            { value: 'examiner', label: 'Examiner', icon: <Gavel size={12} /> },
            { value: 'sergeant', label: 'Strict', icon: <GraduationCap size={12} /> },
          ]}
        />
      </header>

      <div className="grid min-h-0 flex-1 gap-[var(--grid-gap)] lg:grid-cols-[1.5fr_1fr]">
        <Panel pad={false} className="flex min-h-[340px] flex-col overflow-hidden">
          <div className="flex items-center gap-3 border-b border-white/8 px-5 py-3.5">
            <MentorOrb state={mode === 'teacher' ? 'teacher' : mode === 'examiner' ? 'calm' : 'idle'} size={38} />
            <div className="min-w-0">
              <div className="text-[13px] font-medium">Your mentor</div>
              <div className="truncate text-[11px] text-dim">{MODE_COPY[mode].blurb}</div>
            </div>
            <Badge tone="info" >{MODE_COPY[mode].label}</Badge>
          </div>

          <div className="scroll-area flex-1 space-y-4 px-5 py-5">
            {chat.length === 0 && (
              <div className="space-y-3">
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="max-w-[85%] rounded-2xl rounded-tl-sm border border-white/8 bg-white/4 p-3.5">
                  <p className="text-[13px] leading-relaxed">
                    {goal
                      ? `We are working on “${goal.title}”. Here is where you actually stand: ${metrics.verified} of ${metrics.planned} recent missions verified, ${Math.round(metrics.focusMinutes / 60)} focused hours, knowledge score ${metrics.knowledge}.`
                      : 'Set a goal first and I can teach against it.'}
                  </p>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted">
                    Ask me to explain a concept, or switch to Examiner and I will test you instead. Vague answers get followed up — that is the job.
                  </p>
                </motion.div>
                <div className="flex flex-wrap gap-1.5">
                  {['Explain RAG like I am new to it', 'Quiz me on sliding window', 'What am I avoiding?', 'Am I actually improving?'].map((s) => (
                    <button key={s} onClick={() => send(s)} className="chip hover:border-[#38E1FF]/40 hover:text-white">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {chat.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl border p-3.5 text-[13px] leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'rounded-tr-sm border-[#38E1FF]/25 bg-[#38E1FF]/10'
                      : 'rounded-tl-sm border-white/8 bg-white/4'
                  }`}
                >
                  {m.text}
                </div>
              </motion.div>
            ))}
            <div ref={endRef} />
          </div>

          <div className="border-t border-white/8 p-3">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    send()
                  }
                }}
                rows={1}
                placeholder={mode === 'examiner' ? 'Answer the question — no notes' : 'Ask, or explain something back'}
                className="input max-h-32 resize-none py-2.5"
              />
              <button className="btn btn-primary h-[42px] px-3" onClick={() => send()} disabled={!input.trim()}>
                <ArrowUp size={16} />
              </button>
            </div>
          </div>
        </Panel>

        <div className="space-y-5">
          <Panel title="Weakest concepts">
            {weak.length === 0 ? (
              <p className="text-[12.5px] text-dim">Nothing tested yet. The Gate fills this list.</p>
            ) : (
              <div className="space-y-2">
                {weak.map((w) => (
                  <button key={w.concept.id} onClick={() => send(`Explain ${w.concept.name}`)} className="w-full rounded-xl border border-white/8 bg-white/2 p-3 text-left transition hover:border-white/18">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-medium">{w.concept.name}</span>
                      <span className="font-mono text-[11px] text-[#F59E0B]">{Math.round(w.concept.mastery * 100)}%</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-dim">{w.concept.blurb}</p>
                  </button>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="How to use each mode">
            <div className="space-y-3 text-[12px] leading-relaxed text-muted">
              <p><span className="font-medium text-white">Teacher</span> — when the idea has not landed yet.</p>
              <p><span className="font-medium text-white">Examiner</span> — before you call something learned. It will ask three questions and score the answers.</p>
              <p><span className="font-medium text-white">Strict</span> — when you have started negotiating with yourself.</p>
            </div>
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/8 p-3">
              <BrainCircuit size={14} className="mt-0.5 shrink-0 text-[#C4B5FD]" />
              <p className="text-[11px] leading-relaxed text-[#DDD6FE]">
                This prototype answers from a deterministic engine using your own record and curriculum. Connect a model key and the same prompts run on a live model.
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}
