import {
  Archive,
  BrainCircuit,
  ChartLine,
  FileCheck2,
  LayoutDashboard,
  ListChecks,
  NotebookPen,
  RefreshCw,
  Settings2,
  ShieldAlert,
  Target,
  Timer,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useStore, useMetrics } from '../store'

export const NAV: { id: string; label: string; icon: ReactNode; short?: string }[] = [
  { id: 'today', label: 'Today', icon: <LayoutDashboard size={17} />, short: 'Today' },
  { id: 'goals', label: 'Goals', icon: <Target size={17} /> },
  { id: 'missions', label: 'Missions', icon: <ListChecks size={17} /> },
  { id: 'focus', label: 'Focus Room', icon: <Timer size={17} />, short: 'Focus' },
  { id: 'teacher', label: 'AI Teacher', icon: <BrainCircuit size={17} />, short: 'Teacher' },
  { id: 'assessments', label: 'Assessments', icon: <FileCheck2 size={17} /> },
  { id: 'revision', label: 'Revision', icon: <RefreshCw size={17} /> },
  { id: 'journal', label: 'Journal', icon: <NotebookPen size={17} /> },
  { id: 'analytics', label: 'Analytics', icon: <ChartLine size={17} /> },
  { id: 'accountability', label: 'Accountability', icon: <ShieldAlert size={17} /> },
  { id: 'evidence', label: 'Evidence vault', icon: <Archive size={17} /> },
  { id: 'settings', label: 'Settings', icon: <Settings2 size={17} /> },
]

export function Sidebar({ view, go }: { view: string; go: (v: string) => void }) {
  const { settings, sync } = useStore()
  const metrics = useMetrics()
  return (
    <aside className="sidebar">
      <button onClick={() => go('today')} className="sidebar-brand mb-[clamp(8px,1.8vh,22px)] flex shrink-0 items-center gap-2.5 px-2 text-left">
        <Logo />
        <div>
          <div className="font-display text-[13.5px] leading-none font-semibold tracking-tight">Discipline OS</div>
          <div className="mt-1 text-[10px] tracking-[0.14em] text-dim uppercase">accountability engine</div>
        </div>
      </button>

      <nav className="sidebar-nav space-y-0.5">
        {NAV.map((n) => {
          const active = view === n.id
          return (
            <button
              key={n.id}
              onClick={() => go(n.id)}
              className={`nav-item group flex w-full items-center gap-2.5 rounded-xl px-2.5 text-[12.5px] font-medium transition ${
                active ? 'bg-white/7 text-white' : 'text-muted hover:bg-white/4 hover:text-white'
              }`}
            >
              <span className={active ? 'text-[#38E1FF]' : 'text-dim group-hover:text-white'}>{n.icon}</span>
              {n.label}
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#38E1FF]" />}
            </button>
          )
        })}
      </nav>

      <div className="sidebar-card mt-2.5 shrink-0 rounded-xl border border-white/8 bg-white/3 p-3">
        <div className="flex items-center justify-between text-[10.5px] tracking-[0.1em] text-dim uppercase">
          <span>streak</span>
          <span>verified</span>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <span className="streak-value font-display text-lg font-semibold tnum">{metrics.streak}d</span>
          <span className="streak-value font-display text-lg font-semibold tnum text-[#34D399]">{metrics.totalVerified}</span>
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/8">
          <div className="h-full rounded-full bg-gradient-to-r from-[#38E1FF] to-[#8B5CF6]" style={{ width: `${Math.min(100, metrics.consistency)}%` }} />
        </div>
        <p className="mt-1.5 text-[10px] text-dim">{metrics.consistency}% consistency, 14 days</p>
      </div>

      <button onClick={() => go('settings')} className="sidebar-account mt-2 flex shrink-0 items-center gap-2 rounded-xl px-2 py-2 text-left hover:bg-white/4">
        {sync.avatar ? (
          <img src={sync.avatar} alt="" className="h-7 w-7 rounded-full border border-white/15" />
        ) : (
          <div className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-[#38E1FF] to-[#8B5CF6] text-[11px] font-bold text-[#04121a]">
            {(settings.name || 'A').slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <div className="truncate text-[12px] font-medium">{sync.login ? `@${sync.login}` : settings.name || 'Your account'}</div>
          <div className="flex items-center gap-1 text-[10px] text-dim">
            <span className={`h-1.5 w-1.5 rounded-full ${sync.status === 'connected' ? 'bg-[#34D399]' : sync.status === 'error' ? 'bg-[#FB7185]' : 'bg-white/25'}`} />
            {sync.status === 'connected' ? 'synced' : sync.status === 'error' ? 'sync error' : 'local profile'}
          </div>
        </div>
      </button>
    </aside>
  )
}

export function MobileNav({ view, go }: { view: string; go: (v: string) => void }) {
  const items = NAV.filter((n) => n.short)
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-white/8 bg-[#080c16]/95 px-2 py-2 pb-[max(8px,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
      {items.map((n) => {
        const active = view === n.id
        return (
          <button key={n.id} onClick={() => go(n.id)} className={`flex flex-1 flex-col items-center gap-1 rounded-lg py-1 ${active ? 'text-[#38E1FF]' : 'text-dim'}`}>
            {n.icon}
            <span className="text-[9.5px] font-medium">{n.short}</span>
          </button>
        )
      })}
    </nav>
  )
}

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <rect width="32" height="32" rx="9" fill="url(#lg)" opacity="0.18" />
      <rect x="0.5" y="0.5" width="31" height="31" rx="8.5" stroke="url(#lg)" strokeOpacity="0.6" />
      <path d="M16 6l8 4.6v8.8L16 24l-8-4.6v-8.8z" stroke="#38E1FF" strokeWidth="1.4" />
      <path d="M16 12.5v6M16 12.5l3.4 2M16 12.5l-3.4 2" stroke="#8B5CF6" strokeWidth="1.4" />
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="32" y2="32">
          <stop stopColor="#38E1FF" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
    </svg>
  )
}
