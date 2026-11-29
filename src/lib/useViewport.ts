import { useEffect, useState } from 'react'

/** Live viewport size, throttled to one update per frame. */
export function useViewport() {
  const [size, setSize] = useState(() => ({
    w: typeof window === 'undefined' ? 1440 : window.innerWidth,
    h: typeof window === 'undefined' ? 900 : window.innerHeight,
  }))

  useEffect(() => {
    let raf = 0
    const read = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() =>
        setSize((prev) =>
          prev.w === window.innerWidth && prev.h === window.innerHeight ? prev : { w: window.innerWidth, h: window.innerHeight },
        ),
      )
    }
    window.addEventListener('resize', read)
    window.addEventListener('orientationchange', read)
    return () => {
      window.removeEventListener('resize', read)
      window.removeEventListener('orientationchange', read)
      cancelAnimationFrame(raf)
    }
  }, [])

  return size
}

/** True on laptop screens where vertical room is scarce. */
export function useCompact() {
  return useViewport().h <= 780
}
