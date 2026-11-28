import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, CalendarClock, Moon, Scissors } from 'lucide-react'
import { Badge, Modal, Ring } from './ui'
import { useStore } from '../store'
import { reportFor } from '../lib/engine'
import type { TribunalAction } from '../lib/types'

export function Tribunal({ date, onClose, go }: { date: string; onClose: () => void; go: (v: string) => void }) {
  const { missions, sessions, reports, setTribunal, shrinkMission, settings } = useStore()
  const report = useMemo(() => reportFor(missions, sessions, date), [missions, sessions, date])
  const existing = reports.find((r) => r.date === date)
  const [choice, setChoice] = useState<TribunalAction | null>(existing?.action ?? null)
  const [note, setNote] = useState(existing?.explanation ?? '')
  const [done, setDone] = useState(false)

  const open = missions.filter((m) => m.date === date && m.state !== 'verified')
  const passedBedtime = new Date().toTimeString().slice(0, 5) >= settings.bedtime

  const commit = (a: TribunalAction) => {
    setChoice(a)
    if (a === 'essential') open.forEach((m) => shrinkMission(m.id))
    if (a === 'reschedule' || a === 'declare') return
    setTribunal(date, a)
    setDone(true)
  }

  const saveNote = () => {
    setTribunal(date, choice as TribunalAction, note)
    setDone(true)
  }

  return (
    <Modal open onClose={onClose}>
      {!done ? (
        <div className="space-y-5">
          <header>
            <p className="text-[11px] font-medium tracking-[0.14em] text-dim uppercase">Daily accountability report</p>
            <h2 className="mt-2 font-display text-xl font-semibold">The day, as recorded</h2>
          </header>

          <div className="flex items-center gap-5 rounded-2xl border border-white/8 bg-white/2 p-4">
            <Ring value={report.pct} size={104} stroke={9} color={report.pct >= 80 ? '#34D399' : report.pct >= 50 ? '#38E1FF' : '#FB7185'}>
              <div className="text-center">
                <div className="font-display text-2xl font-semibold tnum">{report.pct}%</div>
                <div className="text-[9.5px] tracking-[0.1em] text-dim uppercase">verified</div>
              </div>
            </Ring>
            <div className="space-y-1.5 text-[12.5px] text-muted">
              <p>
                <span className="text-[#34D399]">{report.verified} verified</span> · {report.planned - report.verified} remaining
              </p>
              <p>{report.focusMinutes} focused minutes</p>
              <p className={report.distraction > 25 ? 'text-[#F59E0B]' : ''}>{report.distraction}% of session time was distraction</p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/8 p-4">
            <p className="text-[11px] font-medium tracking-[0.1em] text-[#C4B5FD] uppercase">The mentor says</p>
            <p className="mt-2 text-[13px] leading-relaxed">
              {report.pct === 100
                ? 'Everything you promised is verified. That is the standard — do not spend tomorrow trying to exceed it, just repeat it.'
                : `You planned ${report.planned} missions and verified ${report.verified}. I am not going to pretend the rest is done. Choose how you account for the ${report.planned - report.verified} that are open.`}
            </p>
          </div>

          <div className="space-y-2">
            {[
              {
                id: 'essential' as TribunalAction,
                icon: <Scissors size={15} />,
                title: 'Finish the essential version',
                body: 'Each open mission is cut to 15 minutes and its smallest honest form. The Gate still applies.',
              },
              {
                id: 'reschedule' as TribunalAction,
                icon: <CalendarClock size={15} />,
                title: 'Reschedule, in writing',
                body: 'Write why. Structural reasons adjust the load; avoidance is recorded as a pattern.',
              },
              {
                id: 'declare' as TribunalAction,
                icon: <AlertTriangle size={15} />,
                title: 'Declare the day unsuccessful',
                body: 'No shame screen. You get a recovery plan built from what was actually missed.',
              },
            ].map((o) => (
              <button
                key={o.id}
                onClick={() => (o.id === 'essential' ? commit(o.id) : setChoice(o.id))}
                className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  choice === o.id ? 'border-[#38E1FF]/50 bg-[#38E1FF]/8' : 'border-white/8 bg-white/2 hover:border-white/18'
                }`}
              >
                <span className={`mt-0.5 ${choice === o.id ? 'text-[#38E1FF]' : 'text-dim'}`}>{o.icon}</span>
                <span>
                  <span className="block text-[13px] font-medium">{o.title}</span>
                  <span className="mt-0.5 block text-[11.5px] leading-relaxed text-dim">{o.body}</span>
                </span>
              </button>
            ))}
          </div>

          {(choice === 'reschedule' || choice === 'declare') && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-2 overflow-hidden">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder={choice === 'reschedule' ? 'What actually stopped you? Be specific — this is read against your record.' : 'Anything you want recorded for tomorrow’s recovery plan.'}
                className="input"
              />
              <button className="btn btn-primary w-full" onClick={saveNote} disabled={choice === 'reschedule' && note.trim().length < 12}>
                Record the decision
              </button>
            </motion.div>
          )}

          <p className="flex items-center gap-2 text-[11px] text-dim">
            <Moon size={12} /> {passedBedtime ? `Past your ${settings.bedtime} bedtime — nothing here keeps you awake. Sleep is part of the plan.` : `Bedtime is ${settings.bedtime}. The app never asks you to trade sleep for a checkbox.`}
          </p>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 py-2">
          <Badge tone="good">Recorded</Badge>
          <h3 className="font-display text-xl font-semibold">
            {choice === 'essential' ? 'Cut to the essential version' : choice === 'reschedule' ? 'Rescheduled with a reason' : 'Day declared unsuccessful'}
          </h3>
          <p className="text-[13px] leading-relaxed text-muted">
            {choice === 'essential'
              ? 'Your open missions are now 15-minute essential tasks. Finish one and the day is not a loss.'
              : choice === 'reschedule'
                ? 'The reason is saved with the date. If the same reason appears twice more, the plan changes instead of your discipline being blamed.'
                : 'Tomorrow opens with a recovery plan instead of a fresh set of three. That is the point of declaring it — no pretending, no punishment.'}
          </p>
          {choice === 'declare' && (
            <div className="rounded-xl border border-white/8 bg-white/2 p-3.5 text-[12.5px] leading-relaxed text-muted">
              <p className="mb-2 text-[10.5px] tracking-[0.1em] text-dim uppercase">Tomorrow</p>
              1. One mission only, the smallest open one — the deload rule.<br />
              2. Start inside ten minutes of opening the app.<br />
              3. If it fails again, the plan is wrong, not you — the goal gets resized.
            </div>
          )}
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={() => { onClose(); go('today') }}>
              Back to the day
            </button>
          </div>
        </motion.div>
      )}
    </Modal>
  )
}
