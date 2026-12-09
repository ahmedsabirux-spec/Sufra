import { useEffect, useState } from 'react'

// Hash router: works on any static host, inside the artifact viewer, and from an installed PWA, with deep links.
function parse() {
  const raw = window.location.hash.replace(/^#\/?/, '')
  const [pathA, qs = ''] = raw.split('?')
  const [path, anchor = ''] = pathA.split('#')
  return { segments: path.split('/').filter(Boolean), query: new URLSearchParams(qs), anchor }
}

export function useRoute() {
  const [r, setR] = useState(parse)
  useEffect(() => {
    const on = () => {
      const next = parse()
      setR(next)
      requestAnimationFrame(() => {
        const el = next.anchor ? document.getElementById(next.anchor) : null
        if (el) el.scrollIntoView({ block: 'start' })
        else window.scrollTo({ top: 0 })
        document.getElementById('main')?.focus({ preventScroll: true })
      })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return r
}

export function navigate(path: string, opts: { replace?: boolean } = {}) {
  const h = '#' + (path.startsWith('/') ? path : '/' + path)
  if (opts.replace) {
    history.replaceState(null, '', h)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  } else window.location.hash = h
}

export const href = (path: string) => '#' + path

export function back(fallback: string) {
  if (history.length > 1 && document.referrer !== undefined && sessionStorage.getItem('sufra-nav-depth') !== '0') history.back()
  else navigate(fallback)
}

// Track in-app navigation depth so "Back" never leaves the app when opened from a deep link.
if (typeof window !== 'undefined') {
  try {
    sessionStorage.setItem('sufra-nav-depth', '0')
    window.addEventListener('hashchange', () => {
      const d = Number(sessionStorage.getItem('sufra-nav-depth') || '0') + 1
      sessionStorage.setItem('sufra-nav-depth', String(d))
    })
  } catch {
    /* ignore */
  }
}
