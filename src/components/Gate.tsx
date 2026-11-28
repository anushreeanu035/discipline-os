import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, Play, ShieldCheck, XCircle } from 'lucide-react'
import { Badge, Modal } from './ui'
import { useStore } from '../store'
import { gradeProject, gradeQuiz, gradeTeachBack, quizFor, runCode, uid } from '../lib/engine'
import { challengeFor } from '../lib/curriculum'
import type { Mission, Proof } from '../lib/types'

export function Gate({ mission, onClose }: { mission: Mission; onClose: () => void }) {
  const { goals, verifyMission, failMission } = useStore()
  const goal = goals.find((g) => g.id === mission.goalId)
  const flat = useMemo(() => (goal ? flattenGoal(goal) : []), [goal])
  const concept = flat.find((f) => f.concept.id === mission.conceptId)?.concept
  const challenge = concept ? challengeFor(concept.name) : undefined
  const questions = useMemo(
    () => (concept && goal ? quizFor(concept, goal, mission.type) : []),
    [concept, goal, mission.type],
  )

  const [started] = useState(Date.now())
  const [answers, setAnswers] = useState<number[]>([])
  const [text, setText] = useState('')
  const [artifact, setArtifact] = useState('')
  const [code, setCode] = useState(challenge?.starter ?? '')
  const [codeOut, setCodeOut] = useState<ReturnType<typeof runCode> | null>(null)
  const [result, setResult] = useState<{ passed: boolean; score: number; gap?: string; detail: string } | null>(null)

  const kind = mission.type === 'code' && challenge ? 'code' : mission.type === 'project' ? 'project' : mission.type === 'teach' ? 'teach' : 'quiz'
  const elapsed = Math.round((Date.now() - started) / 1000)

  const pass = (score: number, verdict: 'passed' | 'passed_with_notes', detail: string, gap?: string) => {
    const proof: Proof = {
      id: uid('proof'),
      missionId: mission.id,
      kind: mission.type,
      at: new Date().toISOString(),
      verdict,
      score,
      gap,
      summary: detail,
      artifact: kind === 'code' ? code.slice(0, 400) : artifact || undefined,
    }
    verifyMission(mission.id, proof)
    setResult({ passed: true, score, gap, detail })
  }

  const submitQuiz = () => {
    const g = gradeQuiz(questions, answers)
    if (g.verdict === 'failed') {
      failMission(mission.id, g.gap ?? 'Below the pass mark.')
      setResult({ passed: false, score: g.score, gap: g.gap, detail: `${g.correct}/${g.total} correct` })
    } else {
      pass(g.score, g.verdict, `${g.correct} of ${g.total} correct${elapsed < 12 ? ' · answered unusually fast, flagged for extra proof' : ''}`, g.gap)
    }
  }

  const submitCode = () => {
    if (!challenge) return
    const out = runCode(code, challenge)
    setCodeOut(out)
    if (out.passed) {
      pass(100, 'passed', `${out.ok}/${out.total} tests passed in the sandbox`, undefined)
    } else {
      failMission(mission.id, out.error ? `Code error: ${out.error}` : `${out.ok} of ${out.total} tests passed — the failing case is shown below.`)
      setResult({ passed: false, score: Math.round((out.ok / out.total) * 100), gap: out.error ?? `Failing case: ${out.detail.find((d) => !d.ok)?.input ?? ''}`, detail: `${out.ok}/${out.total} tests` })
    }
  }

  const submitText = () => {
    if (!concept) return
    if (kind === 'project') {
      const g = gradeProject(artifact, text)
      if (g.verdict === 'failed') {
        failMission(mission.id, g.gap ?? 'The artifact does not demonstrate the work yet.')
        setResult({ passed: false, score: g.score, gap: g.gap, detail: 'graded on artifact + explanation' })
      } else {
        pass(g.score, g.verdict, 'Artifact recorded in the evidence vault', g.gap)
      }
      return
    }
    const g = gradeTeachBack(text, concept)
    if (g.verdict === 'failed') {
      failMission(mission.id, g.gap ?? 'Not enough substance yet.')
      setResult({ passed: false, score: g.score, gap: g.gap, detail: 'teach-back graded for accuracy and reasoning' })
    } else {
      pass(g.score, g.verdict, 'Teach-back graded on accuracy, reasoning and example', g.gap)
    }
  }

  const canSubmit =
    kind === 'quiz' ? answers.length === questions.length && answers.every((a) => a !== undefined) : kind === 'code' ? code.trim().length > 20 : text.trim().length > 0

  return (
    <Modal open onClose={onClose} wide={kind === 'code' || kind === 'project'}>
      {!result ? (
        <div className="space-y-5">
          <header>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="info">
                <ShieldCheck size={12} /> The Gate
              </Badge>
              <span className="text-[11px] text-dim">{mission.proof}</span>
            </div>
            <h2 className="mt-3 font-display text-xl font-semibold tracking-tight">{mission.title}</h2>
            <p className="mt-1 text-[13px] text-muted">
              {concept ? concept.blurb : 'Prove the work. A click is not proof.'}
            </p>
          </header>

          {kind === 'quiz' && (
            <div className="space-y-5">
              {questions.map((q, qi) => (
                <div key={qi}>
                  <p className="mb-2.5 text-[13.5px] font-medium">
                    <span className="mr-2 text-[#38E1FF]">{qi + 1}.</span>
                    {q.q}
                  </p>
                  <div className="grid gap-1.5">
                    {q.options.map((o, oi) => (
                      <button
                        key={oi}
                        onClick={() => setAnswers((a) => {
                          const next = [...a]
                          next[qi] = oi
                          return next
                        })}
                        className={`rounded-xl border px-3.5 py-2.5 text-left text-[12.5px] leading-relaxed transition ${
                          answers[qi] === oi
                            ? 'border-[#38E1FF]/60 bg-[#38E1FF]/10 text-white'
                            : 'border-white/8 bg-white/2 text-muted hover:border-white/20 hover:text-white'
                        }`}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {kind === 'code' && challenge && (
            <div className="space-y-3">
              <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
                <p className="text-[12.5px] leading-relaxed text-muted">{challenge.prompt}</p>
              </div>
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                spellCheck={false}
                rows={12}
                className="input font-mono text-[12.5px] leading-relaxed"
              />
              {codeOut && !codeOut.passed && (
                <div className="space-y-1.5 rounded-xl border border-[#FB7185]/25 bg-[#FB7185]/8 p-3 font-mono text-[11.5px]">
                  {codeOut.error && <p className="text-[#FB7185]">{codeOut.error}</p>}
                  {codeOut.detail.map((d, i) => (
                    <p key={i} className={d.ok ? 'text-[#34D399]' : 'text-[#FB7185]'}>
                      {d.ok ? '✓' : '✗'} {d.input} → expected {d.expected}, got {d.got}
                    </p>
                  ))}
                </div>
              )}
              <p className="text-[11px] text-dim">Runs in an isolated evaluator with a hard timeout. Hidden tests are the same ones shown — no gotchas.</p>
            </div>
          )}

          {(kind === 'teach' || mission.type === 'revise') && (
            <div className="space-y-2">
              <label className="text-[11px] font-medium tracking-[0.1em] text-dim uppercase">
                Explain it in your own words
              </label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={8}
                placeholder="What it is, why it works, and one example. Do not copy the definition — a paraphrase that connects cause and effect scores highest."
                className="input leading-relaxed"
              />
              <p className="text-[11px] text-dim">Graded on substance: causal reasoning and a concrete example, not keywords.</p>
            </div>
          )}

          {kind === 'project' && (
            <div className="space-y-3">
              <div>
                <label className="mb-1.5 block text-[11px] font-medium tracking-[0.1em] text-dim uppercase">
                  Artifact — commit, link or file path
                </label>
                <input value={artifact} onChange={(e) => setArtifact(e.target.value)} placeholder="https://github.com/you/repo/commit/…" className="input" />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-medium tracking-[0.1em] text-dim uppercase">
                  What does it do, and what did you have to solve?
                </label>
                <textarea value={text} onChange={(e) => setText(e.target.value)} rows={7} className="input leading-relaxed" />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-white/8 pt-4">
            <span className="text-[11px] text-dim">
              {mission.state === 'not_started' ? 'Starting the Gate unlocks verification' : `Attempt ${mission.attempts + 1}`}
            </span>
            <div className="flex gap-2">
              <button className="btn btn-ghost" onClick={onClose}>
                Not yet
              </button>
              <button className="btn btn-primary" disabled={!canSubmit} onClick={kind === 'quiz' ? submitQuiz : kind === 'code' ? submitCode : submitText}>
                <Play size={14} /> Submit to the Gate
              </button>
            </div>
          </div>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="py-2 text-center">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full" style={{ background: result.passed ? 'rgba(52,211,153,0.12)' : 'rgba(251,113,133,0.12)' }}>
            {result.passed ? <CheckCircle2 size={30} className="text-[#34D399]" /> : <XCircle size={30} className="text-[#FB7185]" />}
          </div>
          <h3 className="font-display text-xl font-semibold">
            {result.passed ? 'Verified' : 'Not verified'}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-[13px] text-muted">
            {result.passed
              ? 'This counts. It is in the evidence vault and the Citadel has a new floor.'
              : result.gap ?? 'The Gate stays closed until the work is actually done.'}
          </p>
          <div className="mx-auto mt-4 flex max-w-sm items-center justify-center gap-3">
            <Badge tone={result.passed ? 'good' : 'bad'}>score {result.score}</Badge>
            <span className="text-[11px] text-dim">{result.detail}</span>
          </div>
          {result.passed && result.gap && (
            <p className="mx-auto mt-3 max-w-sm text-[11.5px] text-[#F59E0B]">{result.gap}</p>
          )}
          {!result.passed && <p className="mt-3 text-[11px] text-dim">It returns tomorrow with this gap attached.</p>}
          <button className="btn btn-primary mt-6 w-full" onClick={onClose}>
            {result.passed ? 'Back to the day' : 'Accept the verdict'}
          </button>
        </motion.div>
      )}
    </Modal>
  )
}

/* local helper to avoid a circular import */
function flattenGoal(goal: import('../lib/types').Goal) {
  return goal.phases.flatMap((p) =>
    p.topics.flatMap((t) => t.concepts.map((c) => ({ concept: c, topicTitle: t.title, topicId: t.id, topicKind: t.kind, phaseTitle: p.title, index: 0 }))),
  )
}
