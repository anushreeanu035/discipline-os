import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Check, Cloud, CloudOff, ExternalLink, KeyRound, Loader2, RefreshCw } from 'lucide-react'
import { useStore } from '../store'
import { Badge, Panel } from './ui'

export function SyncPanel() {
  const { sync, connectSync, disconnectSync, syncNow } = useStore()
  const [token, setToken] = useState('')
  const [showHow, setShowHow] = useState(false)

  const status = sync.status
  const busy = sync.status === 'syncing'
  const connected = status === 'connected' || status === 'syncing' || (status === 'error' && !!sync.token)

  return (
    <Panel title="Account & sync">
      <AnimatePresence mode="wait">
        {!connected ? (
          <motion.div key="off" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/4">
                <CloudOff size={17} className="text-dim" />
              </div>
              <div>
                <p className="text-[13px] leading-relaxed">
                  Right now your record lives in this browser. Sign in with GitHub and it follows the account instead — same streak, same Citadel, on every device you use.
                </p>
                <p className="mt-1 text-[11px] text-dim">
                  No server of ours in the middle: the app keeps a private gist only your account can open, and the token stays on this device.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-white/8 bg-black/25 p-3">
              <ol className="space-y-1.5 text-[11.5px] leading-relaxed text-muted">
                <li>
                  <span className="mr-1.5 text-[#38E1FF]">1</span>
                  <a href="https://github.com/settings/tokens/new?scopes=gist&description=Discipline%20OS%20sync" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline decoration-white/20 underline-offset-2 hover:text-white">
                    Create a token with the <span className="font-mono">gist</span> scope <ExternalLink size={10} />
                  </a>
                </li>
                <li><span className="mr-1.5 text-[#38E1FF]">2</span>Paste it below. Everything else is automatic.</li>
              </ol>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && token.trim() && connectSync(token)}
                placeholder="ghp_… or github_pat_…"
                className="input font-mono text-[12px]"
                autoComplete="off"
                spellCheck={false}
              />
              <button className="btn btn-primary shrink-0" disabled={!token.trim() || busy} onClick={() => connectSync(token)}>
                {busy ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />} Connect
              </button>
            </div>

            {status === 'error' && sync.error && (
              <p className="flex items-start gap-2 rounded-lg border border-[#FB7185]/25 bg-[#FB7185]/8 p-2.5 text-[11.5px] text-[#FECDD3]">
                <AlertTriangle size={13} className="mt-0.5 shrink-0" /> {sync.error}
              </p>
            )}

            <p className="text-[10.5px] leading-relaxed text-dim">
              A gist-scoped token can only create and edit your own gists — nothing else. Revoke it any time at github.com/settings/tokens, or press Disconnect here to forget it.
            </p>
          </motion.div>
        ) : (
          <motion.div key="on" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
            <div className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/3 p-3">
              {sync.avatar ? (
                <img src={sync.avatar} alt="" className="h-9 w-9 rounded-full border border-white/15" />
              ) : (
                <div className="grid h-9 w-9 place-items-center rounded-full bg-white/8 text-[12px] font-semibold">
                  {(sync.login ?? '?').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12.5px] font-medium">{sync.name ?? sync.login}</div>
                <div className="truncate text-[10.5px] text-dim">@{sync.login} · private gist sync</div>
              </div>
              <Badge tone={status === 'error' ? 'bad' : status === 'syncing' ? 'warn' : 'good'}>
                {status === 'error' ? <AlertTriangle size={11} /> : status === 'syncing' ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />}
                {status === 'error' ? 'sync error' : status === 'syncing' ? 'syncing' : 'synced'}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-dim">
              <span>
                {sync.lastSyncedAt
                  ? `Last sync ${new Date(sync.lastSyncedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`
                  : 'Not synced yet'}
              </span>
              <div className="flex gap-2">
                <button className="btn btn-sm" onClick={() => syncNow()} disabled={status === 'syncing'}>
                  <RefreshCw size={12} className={status === 'syncing' ? 'animate-spin' : ''} /> Sync now
                </button>
                <button className="btn btn-sm btn-ghost" onClick={disconnectSync}>
                  Disconnect
                </button>
              </div>
            </div>

            {sync.error && (
              <p className="flex items-start gap-2 rounded-lg border border-[#FB7185]/25 bg-[#FB7185]/8 p-2.5 text-[11.5px] text-[#FECDD3]">
                <AlertTriangle size={13} className="mt-0.5 shrink-0" /> {sync.error}
              </p>
            )}

            <p className="text-[10.5px] leading-relaxed text-dim">
              Sign in with the same account on another device and the record appears there. The newest save wins — if two devices both work offline, the later one replaces the other.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </Panel>
  )
}

/**
 * Keeps the gist in step with the store: one pull+compare shortly after any
 * change, never while a sync is already running.
 */
export function SyncEngine() {
  const { sync, syncNow } = useStore()
  const timer = useRef<number | null>(null)
  const running = useRef(false)
  const signature = useRef('')

  useEffect(() => {
    if (!sync.token) return
    syncNow()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sync.token, sync.gistId])

  useEffect(() => {
    const unsub = useStore.subscribe((s) => {
      const sig = [
        s.missions.length,
        s.proofs.length,
        s.sessions.length,
        s.journal.length,
        s.reports.length,
        s.goals.length,
        s.missions.filter((m) => m.state === 'verified').length,
        JSON.stringify(s.settings),
      ].join('|')
      if (!signature.current) {
        signature.current = sig
        return
      }
      if (sig === signature.current) return
      signature.current = sig
      const st = useStore.getState()
      if (!st.sync.token) return
      if (timer.current) window.clearTimeout(timer.current)
      timer.current = window.setTimeout(async () => {
        if (running.current) return
        running.current = true
        await useStore.getState().syncNow()
        running.current = false
      }, 5000)
    })
    return () => {
      unsub()
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [])

  return null
}
