import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CloudOff,
  ExternalLink,
  GitBranch,
  Info,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
} from 'lucide-react'
import { useStore } from '../store'
import { Badge, Panel } from './ui'
import { loadSupabaseConfig, supabaseReady } from '../lib/supabase'
import { onAuthChange } from '../lib/supabaseSync'

type Tab = 'email' | 'github'

export function SyncPanel() {
  const { sync } = useStore()
  const [tab, setTab] = useState<Tab>('email')
  const [configured, setConfigured] = useState(() => supabaseReady())

  useEffect(() => {
    if (configured) return
    let alive = true
    loadSupabaseConfig().then(() => {
      if (alive) setConfigured(supabaseReady())
    })
    return () => {
      alive = false
    }
  }, [configured])

  const signedIn = sync.provider === 'supabase' && !!sync.userId

  return (
    <Panel
      title="Account & sync"
      action={
        <div className="flex rounded-lg border border-white/10 bg-black/30 p-0.5">
          {([
            { id: 'email' as Tab, label: 'Email', icon: <Mail size={11} /> },
            { id: 'github' as Tab, label: 'GitHub', icon: <GitBranch size={11} /> },
          ]).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] transition ${
                tab === t.id ? 'bg-white/10 text-white' : 'text-dim hover:text-muted'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      }
    >
      <AnimatePresence mode="wait">
        {tab === 'email' ? (
          <motion.div key="email" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {!configured ? (
              <NotConfigured />
            ) : sync.recoveryMode ? (
              <RecoveryForm />
            ) : signedIn ? (
              <SignedIn email={sync.email ?? ''} />
            ) : (
              <EmailForm notice={sync.notice} error={sync.provider === 'github' ? undefined : sync.error} />
            )}
          </motion.div>
        ) : (
          <motion.div key="github" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <GithubPanel />
          </motion.div>
        )}
      </AnimatePresence>
    </Panel>
  )
}

/* ---------------------------------------------------------------- email tab */

function NotConfigured() {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/4">
          <CloudOff size={17} className="text-dim" />
        </div>
        <div>
          <p className="text-[13px] leading-relaxed">
            Email accounts need a Supabase project. This build does not have one wired in yet, so your record stays in this browser.
          </p>
        </div>
      </div>
      <div className="rounded-xl border border-white/8 bg-black/25 p-3">
        <ol className="space-y-1.5 text-[11.5px] leading-relaxed text-muted">
          <li>
            <span className="mr-1.5 text-[#38E1FF]">1</span>
            Create a project at{' '}
            <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline decoration-white/20 underline-offset-2 hover:text-white">
              supabase.com <ExternalLink size={10} />
            </a>
          </li>
          <li>
            <span className="mr-1.5 text-[#38E1FF]">2</span>
            Run <span className="font-mono text-[10.5px]">supabase/schema.sql</span> in the SQL editor.
          </li>
          <li>
            <span className="mr-1.5 text-[#38E1FF]">3</span>
            Put the project URL and anon key in <span className="font-mono text-[10.5px]">supabase.json</span> next to the site, or set{' '}
            <span className="font-mono text-[10.5px]">VITE_SUPABASE_URL</span> / <span className="font-mono text-[10.5px]">VITE_SUPABASE_ANON_KEY</span> at build time.
          </li>
        </ol>
      </div>
    </div>
  )
}

function SignedIn({ email }: { email: string }) {
  const { sync, syncNow, signOutEmail } = useStore()
  const status = sync.status
  const busy = status === 'syncing'

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/3 p-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/8 text-[12px] font-semibold">
          {(email || '?').slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[12.5px] font-medium">{email}</div>
          <div className="truncate text-[10.5px] text-dim">email account · synced across devices</div>
        </div>
        <Badge tone={status === 'error' ? 'bad' : busy ? 'warn' : 'good'}>
          {status === 'error' ? <AlertTriangle size={11} /> : busy ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />}
          {status === 'error' ? 'sync error' : busy ? 'syncing' : 'synced'}
        </Badge>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-dim">
        <span>
          {sync.lastSyncedAt
            ? `Last sync ${new Date(sync.lastSyncedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`
            : 'Not synced yet'}
        </span>
        <div className="flex gap-2">
          <button className="btn btn-sm" onClick={() => syncNow()} disabled={busy}>
            <RefreshCw size={12} className={busy ? 'animate-spin' : ''} /> Sync now
          </button>
          <button className="btn btn-sm btn-ghost" onClick={() => signOutEmail()}>
            <LogOut size={12} /> Sign out
          </button>
        </div>
      </div>

      {sync.notice && !sync.error && <Notice text={sync.notice} />}

      {sync.error && (
        <p className="flex items-start gap-2 rounded-lg border border-[#FB7185]/25 bg-[#FB7185]/8 p-2.5 text-[11.5px] text-[#FECDD3]">
          <AlertTriangle size={13} className="mt-0.5 shrink-0" /> {sync.error}
        </p>
      )}

      <p className="text-[10.5px] leading-relaxed text-dim">
        Sign in with this address on any device and the record appears there. The newest save wins — if two devices work offline, the later one replaces the other.
      </p>
    </div>
  )
}

export function EmailForm({ notice, error, initialMode = 'signup' }: { notice?: string; error?: string; initialMode?: 'signup' | 'signin' }) {
  const { sync, signInEmail, signUpEmail, resetEmail } = useStore()
  const [mode, setMode] = useState<'signup' | 'signin'>(initialMode)
  const [email, setEmail] = useState(sync.email ?? '')
  const [password, setPassword] = useState('')
  const [local, setLocal] = useState<string | undefined>()
  const busy = sync.status === 'syncing'
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())

  const submit = async () => {
    setLocal(undefined)
    if (!emailOk) return setLocal('That email address does not look right.')
    if (mode === 'signup' && password.length < 6) return setLocal('Use a password of at least 6 characters.')
    if (mode === 'signin' && !password) return setLocal('Enter your password.')
    if (mode === 'signup') await signUpEmail(email, password)
    else await signInEmail(email, password)
  }

  const forgot = async () => {
    setLocal(undefined)
    if (!emailOk) return setLocal('Enter your email first, then ask for the link.')
    await resetEmail(email)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#38E1FF]/25 bg-[#38E1FF]/8">
          <Mail size={17} className="text-[#38E1FF]" />
        </div>
        <div>
          <p className="text-[13px] leading-relaxed">
            {mode === 'signup'
              ? 'Create an account and the record follows the address instead of the browser — same streak, same Citadel, on every device.'
              : 'Sign in and this device picks up wherever the record left off.'}
          </p>
          <p className="mt-1 text-[11px] text-dim">
            Email and password only. No name, no avatar, nothing sold — the account exists to carry your record between devices.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="you@example.com"
          className="input text-[12.5px]"
          autoComplete="email"
          spellCheck={false}
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder={mode === 'signup' ? 'Choose a password' : 'Your password'}
          className="input text-[12.5px]"
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
        />
        <button className="btn btn-primary shrink-0" disabled={busy} onClick={submit}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : mode === 'signup' ? <ArrowRight size={14} /> : <KeyRound size={14} />}
          {mode === 'signup' ? 'Create account' : 'Sign in'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
        <button onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setLocal(undefined) }} className="text-[#38E1FF] hover:underline underline-offset-2">
          {mode === 'signup' ? 'I already have an account' : 'Create an account instead'}
        </button>
        {mode === 'signin' && (
          <button onClick={forgot} className="text-dim hover:text-muted hover:underline underline-offset-2">
            Forgot your password?
          </button>
        )}
      </div>

      {(local || error) && (
        <p className="flex items-start gap-2 rounded-lg border border-[#FB7185]/25 bg-[#FB7185]/8 p-2.5 text-[11.5px] text-[#FECDD3]">
          <AlertTriangle size={13} className="mt-0.5 shrink-0" /> {local ?? error}
        </p>
      )}

      {notice && !local && !error && <Notice text={notice} />}
    </div>
  )
}

function RecoveryForm() {
  const { sync, saveNewPassword } = useStore()
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [local, setLocal] = useState<string | undefined>()
  const busy = sync.status === 'syncing'

  const submit = async () => {
    setLocal(undefined)
    if (password.length < 6) return setLocal('Use a password of at least 6 characters.')
    if (password !== again) return setLocal('The two passwords do not match.')
    await saveNewPassword(password)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#38E1FF]/25 bg-[#38E1FF]/8">
          <KeyRound size={17} className="text-[#38E1FF]" />
        </div>
        <div>
          <p className="text-[13px] leading-relaxed">Set a new password for {sync.email ?? 'your account'}.</p>
          <p className="mt-1 text-[11px] text-dim">The reset link proved it is you; this is the password you will use from now on.</p>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New password"
          className="input text-[12.5px]"
          autoComplete="new-password"
        />
        <input
          type="password"
          value={again}
          onChange={(e) => setAgain(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="Repeat it"
          className="input text-[12.5px]"
          autoComplete="new-password"
        />
        <button className="btn btn-primary shrink-0" disabled={busy} onClick={submit}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Save password
        </button>
      </div>
      {(local || sync.error) && (
        <p className="flex items-start gap-2 rounded-lg border border-[#FB7185]/25 bg-[#FB7185]/8 p-2.5 text-[11.5px] text-[#FECDD3]">
          <AlertTriangle size={13} className="mt-0.5 shrink-0" /> {local ?? sync.error}
        </p>
      )}
    </div>
  )
}

function Notice({ text }: { text: string }) {
  return (
    <p className="flex items-start gap-2 rounded-lg border border-[#38E1FF]/25 bg-[#38E1FF]/8 p-2.5 text-[11.5px] text-[#CFF9FF]">
      <Info size={13} className="mt-0.5 shrink-0 text-[#38E1FF]" /> {text}
    </p>
  )
}

/* --------------------------------------------------------------- github tab */

function GithubPanel() {
  const { sync, connectSync, disconnectSync, syncNow } = useStore()
  const [token, setToken] = useState('')

  const status = sync.status
  const busy = status === 'syncing'
  const connected = sync.provider !== 'supabase' && (!!sync.token || status === 'error' && !!sync.login)

  if (!connected) {
    return (
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/4">
            <CloudOff size={17} className="text-dim" />
          </div>
          <div>
            <p className="text-[13px] leading-relaxed">
              Or keep your record in a GitHub account you already own: a private gist only that account can open, no server of ours in the middle.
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

        {status === 'error' && sync.provider !== 'supabase' && sync.error && (
          <p className="flex items-start gap-2 rounded-lg border border-[#FB7185]/25 bg-[#FB7185]/8 p-2.5 text-[11.5px] text-[#FECDD3]">
            <AlertTriangle size={13} className="mt-0.5 shrink-0" /> {sync.error}
          </p>
        )}

        <p className="text-[10.5px] leading-relaxed text-dim">
          A gist-scoped token can only create and edit your own gists — nothing else. Revoke it any time at github.com/settings/tokens, or press Disconnect here to forget it.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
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
        <Badge tone={status === 'error' ? 'bad' : busy ? 'warn' : 'good'}>
          {status === 'error' ? <AlertTriangle size={11} /> : busy ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />}
          {status === 'error' ? 'sync error' : busy ? 'syncing' : 'synced'}
        </Badge>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-dim">
        <span>
          {sync.lastSyncedAt
            ? `Last sync ${new Date(sync.lastSyncedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`
            : 'Not synced yet'}
        </span>
        <div className="flex gap-2">
          <button className="btn btn-sm" onClick={() => syncNow()} disabled={busy}>
            <RefreshCw size={12} className={busy ? 'animate-spin' : ''} /> Sync now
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
    </div>
  )
}

/**
 * Keeps the record in step with whichever account is signed in: one pull+compare
 * shortly after any change, never while a sync is already running.
 */
export function SyncEngine() {
  const { sync, syncNow, restoreAccount } = useStore()
  const timer = useRef<number | null>(null)
  const running = useRef(false)
  const signature = useRef('')
  const restored = useRef(false)

  // Pick up a session left in this browser, or one that just arrived from a
  // confirmation / reset link. The listener has to exist before the client
  // starts, or the event fired while the project config was still loading is
  // lost — so load the config, attach, then restore.
  useEffect(() => {
    if (restored.current) return
    restored.current = true
    let off = () => {}
    let alive = true
    ;(async () => {
      if (!supabaseReady()) await loadSupabaseConfig()
      if (!alive || !supabaseReady()) return
      off = onAuthChange((account, event) => {
        const st = useStore.getState()
        if (event === 'PASSWORD_RECOVERY') {
          st.setSync({ provider: 'supabase', email: account?.email ?? st.sync.email, recoveryMode: true, error: undefined })
        } else if (event === 'SIGNED_IN' && account) {
          st.setSync({
            provider: 'supabase',
            userId: account.userId,
            email: account.email,
            status: 'connected',
            recoveryMode: false,
            error: undefined,
          })
          if (!st.sync.userId) st.syncNow()
        } else if (event === 'SIGNED_OUT') {
          st.setSync({ status: 'off', userId: undefined, recoveryMode: false })
        }
      })
      await restoreAccount()
    })()
    return () => {
      alive = false
      off()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (sync.provider === 'supabase') {
      if (!sync.userId) return
    } else if (!sync.token) {
      return
    }
    syncNow()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sync.provider, sync.userId, sync.token, sync.gistId])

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
      if (st.sync.provider === 'supabase' ? !st.sync.userId : !st.sync.token) return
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
