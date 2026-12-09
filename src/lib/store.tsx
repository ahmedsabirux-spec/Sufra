import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppState, Session } from './types.ts'
import { seedState, STATE_VERSION } from './seed.ts'

const KEY = 'sufra-demo-state'
const SESSION_KEY = 'sufra-demo-session'

function safeRead<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}
function safeWrite(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage unavailable — state lives in memory for this visit */
  }
}

function loadState(): AppState {
  const s = safeRead<AppState>(KEY)
  return s && s.version === STATE_VERSION ? s : seedState()
}

export interface Toast {
  id: number
  message: string
  tone: 'success' | 'info' | 'error'
}

interface Store {
  state: AppState
  update: (fn: (s: AppState) => AppState) => void
  session: Session | null
  setSession: (s: Session | null) => void
  resetDemo: () => void
  toasts: Toast[]
  toast: (message: string, tone?: Toast['tone']) => void
  dismissToast: (id: number) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState)
  const [session, setSessionState] = useState<Session | null>(() => safeRead<Session>(SESSION_KEY))
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(1)

  useEffect(() => safeWrite(KEY, state), [state])

  // Keep multiple tabs in sync (handy when judges open org + donor side by side).
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue))
        } catch {
          /* ignore */
        }
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const setSession = useCallback((s: Session | null) => {
    setSessionState(s)
    safeWrite(SESSION_KEY, s)
  }, [])

  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const toast = useCallback(
    (message: string, tone: Toast['tone'] = 'success') => {
      const id = nextId.current++
      setToasts((t) => [...t.slice(-1), { id, message, tone }])
      setTimeout(() => dismissToast(id), 3500)
    },
    [dismissToast],
  )

  const value = useMemo<Store>(
    () => ({
      state,
      update: (fn) => setState((s) => fn(s)),
      session,
      setSession,
      resetDemo: () => setState(seedState()),
      toasts,
      toast,
      dismissToast,
    }),
    [state, session, setSession, toasts, toast, dismissToast],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside provider')
  return s
}
