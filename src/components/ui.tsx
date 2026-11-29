import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'

export function Panel({
  children,
  className = '',
  title,
  action,
  pad = true,
}: {
  children: ReactNode
  className?: string
  title?: string
  action?: ReactNode
  pad?: boolean
}) {
  return (
    <section className={`glass relative min-w-0 ${pad ? 'p-[var(--panel-pad)]' : ''} ${className}`}>
      {(title || action) && (
        <header className={`flex items-center justify-between gap-3 ${pad ? 'mb-4' : 'px-[var(--panel-pad)] pt-4 pb-3'}`}>
          {title && <h2 className="font-display text-[13px] font-semibold tracking-[0.12em] text-muted uppercase">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

export function Ring({
  value,
  size = 132,
  stroke = 10,
  color = '#38E1FF',
  track = 'rgba(255,255,255,0.08)',
  children,
}: {
  value: number
  size?: number
  stroke?: number
  color?: string
  track?: string
  children?: ReactNode
}) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ - (pct / 100) * circ }}
          transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1] }}
          style={{ filter: `drop-shadow(0 0 10px ${color}55)` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

export function Sparkline({
  data,
  color = '#38E1FF',
  height = 64,
  fill = true,
}: {
  data: number[]
  color?: string
  height?: number
  fill?: boolean
}) {
  const w = 320
  const max = Math.max(1, ...data)
  const step = w / Math.max(1, data.length - 1)
  const pts = data.map((v, i) => [i * step, height - 6 - (v / max) * (height - 14)] as const)
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  const area = `${line} L${w},${height} L0,${height} Z`
  const id = `g${color.replace('#', '')}`
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="w-full" style={{ height }} preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={area} fill={`url(#${id})`} />}
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
      {pts.length > 0 && <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="3" fill={color} />}
    </svg>
  )
}

export function Stat({
  label,
  value,
  unit,
  hint,
  tone = 'default',
}: {
  label: string
  value: string | number
  unit?: string
  hint?: string
  tone?: 'default' | 'good' | 'warn' | 'bad'
}) {
  const color =
    tone === 'good' ? 'text-[#34D399]' : tone === 'warn' ? 'text-[#F59E0B]' : tone === 'bad' ? 'text-[#FB7185]' : 'text-white'
  return (
    <div>
      <div className="text-[11px] font-medium tracking-[0.1em] text-dim uppercase">{label}</div>
      <div className={`mt-1.5 font-display text-[26px] leading-none font-semibold tnum ${color}`}>
        {value}
        {unit && <span className="ml-1 text-[13px] font-medium text-muted">{unit}</span>}
      </div>
      {hint && <div className="mt-1.5 text-[11px] text-dim">{hint}</div>}
    </div>
  )
}

export function Bar({ value, color = '#38E1FF', height = 6 }: { value: number; color?: string; height?: number }) {
  return (
    <div className="w-full overflow-hidden rounded-full bg-white/8" style={{ height }}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
        style={{ background: color, boxShadow: `0 0 12px ${color}66` }}
        className="h-full rounded-full"
      />
    </div>
  )
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'info'
}) {
  const map: Record<string, string> = {
    neutral: 'text-muted border-white/10 bg-white/4',
    good: 'text-[#34D399] border-[#34D399]/25 bg-[#34D399]/10',
    warn: 'text-[#F59E0B] border-[#F59E0B]/25 bg-[#F59E0B]/10',
    bad: 'text-[#FB7185] border-[#FB7185]/25 bg-[#FB7185]/10',
    info: 'text-[#38E1FF] border-[#38E1FF]/25 bg-[#38E1FF]/10',
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-[3px] text-[11px] font-medium ${map[tone]}`}>
      {children}
    </span>
  )
}

export function Modal({
  open,
  onClose,
  children,
  wide,
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  wide?: boolean
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-[#03060d]/85 backdrop-blur-md" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.99 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            className={`glass relative z-10 max-h-[min(90vh,90dvh)] w-full overflow-y-auto scroll-area ${wide ? 'max-w-4xl' : 'max-w-lg'} p-6`}
          >
            <button className="absolute top-4 right-4 text-dim transition hover:text-white" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
}: {
  options: { value: T; label: string; icon?: ReactNode }[]
  value: T
  onChange: (v: T) => void
  size?: 'sm' | 'md'
}) {
  return (
    <div className="inline-flex rounded-xl border border-white/10 bg-black/30 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`relative flex items-center gap-1.5 rounded-lg font-medium transition ${
            size === 'sm' ? 'px-2.5 py-1 text-[11.5px]' : 'px-3.5 py-1.5 text-xs'
          } ${value === o.value ? 'text-[#04121a]' : 'text-muted hover:text-white'}`}
        >
          {value === o.value && (
            <motion.span
              layoutId={`seg-${options.map((x) => x.value).join('')}`}
              className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#38E1FF] to-[#8B5CF6]"
              transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
            />
          )}
          <span className="relative z-10 flex items-center gap-1.5">
            {o.icon}
            {o.label}
          </span>
        </button>
      ))}
    </div>
  )
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-white/10 py-12 text-center">
      <p className="text-sm font-medium text-muted">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-xs text-dim">{hint}</p>}
    </div>
  )
}

export function SectionTitle({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="min-w-0">
      <h1 className="page-title font-display font-semibold tracking-tight">{children}</h1>
      {sub && <p className="page-sub mt-1 max-w-[70ch] text-muted">{sub}</p>}
    </div>
  )
}
