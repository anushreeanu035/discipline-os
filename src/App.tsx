import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from './store'
import { MobileNav, Sidebar } from './components/Sidebar'
import { Onboarding } from './views/Onboarding'
import { Today } from './views/Today'
import { Goals } from './views/Goals'
import { Missions, Assessments, Revision, Evidence } from './views/Work'
import { FocusRoom } from './views/FocusRoom'
import { Teacher } from './views/Teacher'
import { Journal, Analytics, Accountability, SettingsView } from './views/Misc'
import { SyncEngine } from './components/SyncPanel'

export default function App() {
  const { settings, ensureToday, purgeSeededData } = useStore()
  const [view, setView] = useState('today')

  // Clean out anything an earlier build generated on its own before the app
  // trusts a single number on screen.
  useEffect(() => {
    purgeSeededData()
  }, [purgeSeededData])

  useEffect(() => {
    if (settings.onboarded) ensureToday()
  }, [settings.onboarded, ensureToday])

  useEffect(() => {
    const t = setInterval(() => ensureToday(), 60_000)
    return () => clearInterval(t)
  }, [ensureToday])

  if (!settings.onboarded)
    return (
      <>
        <SyncEngine />
        <Onboarding />
      </>
    )

  const go = (v: string) => {
    setView(v)
    requestAnimationFrame(() => {
      document.querySelector('.scroll-area')?.scrollTo({ top: 0 })
      window.scrollTo({ top: 0 })
    })
  }

  const [base, arg] = view.split(':')

  return (
    <div className="app-vignette flex h-screen overflow-hidden bg-[#070a12]">
      <SyncEngine />
      <Sidebar view={base} go={go} />

      <main className="scroll-area relative z-10 flex-1 pb-20 lg:pb-0">
        <div className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 lg:py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
            >
              {base === 'today' && <Today go={go} />}
              {base === 'goals' && <Goals />}
              {base === 'missions' && <Missions go={go} />}
              {base === 'focus' && <FocusRoom initial={arg} go={go} />}
              {base === 'teacher' && <Teacher />}
              {base === 'assessments' && <Assessments />}
              {base === 'revision' && <Revision />}
              {base === 'journal' && <Journal />}
              {base === 'analytics' && <Analytics />}
              {base === 'accountability' && <Accountability />}
              {base === 'evidence' && <Evidence />}
              {base === 'settings' && <SettingsView />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <MobileNav view={base} go={go} />
    </div>
  )
}
