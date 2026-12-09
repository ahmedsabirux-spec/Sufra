import { useEffect, useState } from 'react'

// Tiny hash router: works on any static host (Replit, Netlify, a single HTML file) with deep links.
function current(): string[] {
  const h = window.location.hash.replace(/^#\/?/, '')
  return h.split('?')[0].split('/').filter(Boolean)
}

export function useRoute(): string[] {
  const [route, setRoute] = useState(current)
  useEffect(() => {
    const on = () => {
      setRoute(current())
      window.scrollTo({ top: 0 })
      // Move focus to main content for screen-reader users on route change.
      requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }))
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export function navigate(path: string) {
  window.location.hash = path.startsWith('#') ? path : '#' + path
}

export function href(path: string) {
  return '#' + path
}
