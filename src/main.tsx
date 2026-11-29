import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

/**
 * Keep a long-open tab, or a reload inside the CDN's HTML cache, from running
 * yesterday's build: ask for the deploy id (uncached), and when it has moved on,
 * reload once through a fresh URL.
 */
const BUILD_KEY = 'discipline-os-build'
const RELOAD_KEY = 'discipline-os-reloaded'

async function checkForNewBuild() {
  try {
    const href = new URL('version.json', document.baseURI).href + `?t=${Date.now()}`
    const res = await fetch(href, { cache: 'no-store' })
    if (!res.ok) return
    const { build } = (await res.json()) as { build?: string }
    if (!build) return
    const seen = localStorage.getItem(BUILD_KEY)
    if (!seen) {
      localStorage.setItem(BUILD_KEY, build)
      return
    }
    if (seen === build) return
    localStorage.setItem(BUILD_KEY, build)
    if (sessionStorage.getItem(RELOAD_KEY) === build) return
    sessionStorage.setItem(RELOAD_KEY, build)
    const url = new URL(window.location.href)
    url.searchParams.set('v', build)
    window.location.replace(url.toString())
  } catch {
    // Offline, or the file is missing on an older deploy: nothing to do.
  }
}

if (import.meta.env.PROD) {
  void checkForNewBuild()
  window.setInterval(() => void checkForNewBuild(), 60_000)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void checkForNewBuild()
  })
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('sw.js', document.baseURI).href, { scope: './', updateViaCache: 'none' }).catch(() => {})
  })
}
