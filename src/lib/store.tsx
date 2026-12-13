import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppState, Role, Session } from './types.ts'
import { fetchState, getNetwork, isOffline, loadState, mutate, newKey, NetworkError, resetServer, serverState, setNetwork, STORE_KEY, type NetworkSettings } from './api.ts'
import { DomainError } from './domain.ts'

const SESSION_KEY = 'sufra-v2-session'
const LANG_KEY = 'sufra-v2-lang'

export type Lang = 'en' | 'ur'

export interface Toast {
  id: number
  message: string
  tone: 'success' | 'info' | 'error'
  action?: { label: string; run: () => void }
}

interface Store {
  state: AppState
  session: Session | null
  signIn: (role: Role, actorId: string, founder?: Session['founder']) => void
  signOut: (expired?: boolean) => void
  sessionExpired: boolean
  network: NetworkSettings
  setNetwork: (n: Partial<NetworkSettings>) => void
  online: boolean
  showingCache: boolean
  loading: boolean
  refresh: () => Promise<void>
  resetDemo: () => void
  apply: (s: AppState) => void
  toasts: Toast[]
  toast: (message: string, tone?: Toast['tone'], action?: Toast['action']) => void
  dismissToast: (id: number) => void
  lang: Lang
  setLang: (l: Lang) => void
}

const Ctx = createContext<Store | null>(null)

function readJSON<T>(k: string): T | null {
  try {
    const v = localStorage.getItem(k)
    return v ? (JSON.parse(v) as T) : null
  } catch {
    return null
  }
}
function writeJSON(k: string, v: unknown) {
  try {
    if (v === null) localStorage.removeItem(k)
    else localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* ignore */
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState)
  const [session, setSession] = useState<Session | null>(() => readJSON<Session>(SESSION_KEY))
  const [sessionExpired, setSessionExpired] = useState(false)
  const [network, setNet] = useState<NetworkSettings>(getNetwork)
  const [online, setOnline] = useState(!isOffline())
  const [showingCache, setShowingCache] = useState(false)
  const [loading, setLoading] = useState(true)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [lang, setLangState] = useState<Lang>(() => (readJSON<Lang>(LANG_KEY) === 'ur' ? 'ur' : 'en'))
  const nextId = useRef(1)

  const refresh = useCallback(async () => {
    setLoading(true)
    const r = await fetchState()
    setState(r.state)
    setShowingCache(r.fromCache)
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // Other tabs (e.g. donor + organization side by side) write the same store: pick up their changes.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORE_KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue))
        } catch {
          /* ignore */
        }
      }
    }
    const onNet = () => {
      const o = !isOffline()
      setOnline(o)
      if (o) refresh()
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('online', onNet)
    window.addEventListener('offline', onNet)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('online', onNet)
      window.removeEventListener('offline', onNet)
    }
  }, [refresh])

  useEffect(() => {
    document.documentElement.lang = lang === 'ur' ? 'ur' : 'en'
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr'
  }, [lang])

  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const toast = useCallback(
    (message: string, tone: Toast['tone'] = 'success', action?: Toast['action']) => {
      const id = nextId.current++
      setToasts((t) => [...t.slice(-1), { id, message, tone, action }])
      setTimeout(() => dismissToast(id), action ? 8000 : 4000)
    },
    [dismissToast],
  )

  const value = useMemo<Store>(
    () => ({
      state,
      session,
      signIn: (role, actorId, founder) => {
        const s: Session = founder ? { role, actorId, founder } : { role, actorId }
        setSession(s)
        setSessionExpired(false)
        writeJSON(SESSION_KEY, s)
      },
      signOut: (expired = false) => {
        setSession(null)
        setSessionExpired(expired)
        writeJSON(SESSION_KEY, null)
      },
      sessionExpired,
      network,
      setNetwork: (n) => {
        setNetwork(n)
        const next = getNetwork()
        setNet(next)
        setOnline(!isOffline())
        if (n.offline === false) refresh()
      },
      online,
      showingCache,
      loading,
      refresh,
      resetDemo: () => setState(resetServer()),
      apply: (s) => setState(s),
      toasts,
      toast,
      dismissToast,
      lang,
      setLang: (l) => {
        setLangState(l)
        writeJSON(LANG_KEY, l)
      },
    }),
    [state, session, sessionExpired, network, online, showingCache, loading, refresh, toasts, toast, dismissToast, lang],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside provider')
  return s
}

export function useSession() {
  const { session, state } = useStore()
  if (!session) return { session: null, name: '', actor: null as null | { name: string } }
  const list =
    session.role === 'organization' ? state.organizations : session.role === 'donor' ? state.donors : session.role === 'volunteer' ? state.volunteers : state.admins
  const actor = (list as { id: string; name: string }[]).find((x) => x.id === session.actorId) ?? null
  return { session, name: actor?.name ?? '', actor }
}

/**
 * Run a write through the simulated server. Guarantees:
 * - one in-flight call per hook (repeat taps are ignored while pending)
 * - the same idempotency key is reused when retrying the same submission, so a retry can't double-write
 * - success is only reported after the server has saved
 */
export function useMutation() {
  const { apply, toast } = useStore()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const keyRef = useRef(newKey())
  const busy = useRef(false)

  const run = useCallback(
    async <R,>(fn: (s: AppState) => { state: AppState; result: R }, opts: { success?: string | ((r: R) => string); retry?: boolean; onDomainError?: (e: DomainError) => void; onSuccess?: (r: R) => void } = {}): Promise<R | undefined> => {
      if (busy.current) return undefined
      busy.current = true
      setPending(true)
      setError(null)
      try {
        const out = await mutate(keyRef.current, fn)
        apply(out.state)
        keyRef.current = newKey() // fresh key for the next, different submission
        if (opts.success) toast(typeof opts.success === 'function' ? opts.success(out.result) : opts.success, 'success')
        opts.onSuccess?.(out.result) // also runs when the success came from a toast Retry
        return out.result
      } catch (e) {
        if (e instanceof NetworkError) {
          // Keep the same key: a retry of this exact submission is safe.
          const msg = e.message
          setError(msg)
          toast(msg, 'error', opts.retry === false ? undefined : { label: 'Retry', run: () => run(fn, opts) })
        } else if (e instanceof DomainError) {
          const withState = e as DomainError & { state?: AppState }
          if (withState.state) apply(withState.state)
          else if (['conflict', 'stale', 'not-found'].includes(e.code)) apply(serverState()) // show what changed
          setError(e.message)
          opts.onDomainError?.(e)
          keyRef.current = newKey()
        } else {
          setError('Something went wrong. Nothing was saved.')
          console.error(e)
        }
        return undefined
      } finally {
        busy.current = false
        setPending(false)
      }
    },
    [apply, toast],
  )
  return { run, pending, error, setError }
}
