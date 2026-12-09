// Simulated backend for the demo. It behaves like a remote API so the UI handles real-world conditions honestly:
// - every write waits for a (configurable) network round-trip before the UI shows success
// - offline / failing requests reject, and nothing is saved
// - writes re-run domain validation against the *latest persisted* state (other tabs, other donors) → conflicts are caught
// - idempotency keys make repeated taps / retries safe: the same key returns the first result instead of writing twice
// Swap this file for a Supabase/REST client to go live; the UI only depends on `mutate` and `NetworkError`.
import type { AppState } from './types.ts'
import { seedState, STATE_VERSION } from './seed.ts'

export const STORE_KEY = 'sufra-v2-state'
const IDEM_KEY = 'sufra-v2-idem'
const NET_KEY = 'sufra-v2-network'

export type Speed = 'normal' | 'slow'
export interface NetworkSettings {
  speed: Speed
  offline: boolean // simulated offline (on top of navigator.onLine)
  failNext: boolean // the next write fails with a server error (to test retry)
}

const mem: { state?: AppState; idem: Record<string, unknown>; net: NetworkSettings } = {
  idem: {},
  net: { speed: 'normal', offline: false, failNext: false },
}

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v))
  } catch {
    /* storage may be unavailable (private mode / sandbox) — memory copy still works for this visit */
  }
}

export function loadState(): AppState {
  const s = read<AppState>(STORE_KEY)
  if (s && s.version === STATE_VERSION) {
    mem.state = s
    return s
  }
  const fresh = seedState()
  mem.state = fresh
  write(STORE_KEY, fresh)
  return fresh
}

/** The "server's" current copy: localStorage (shared by tabs) or the in-memory fallback. */
export function serverState(): AppState {
  const s = read<AppState>(STORE_KEY)
  return s && s.version === STATE_VERSION ? s : mem.state ?? loadState()
}

export function resetServer(): AppState {
  const fresh = seedState()
  mem.state = fresh
  mem.idem = {}
  write(STORE_KEY, fresh)
  write(IDEM_KEY, {})
  return fresh
}

export function getNetwork(): NetworkSettings {
  return { ...mem.net, ...(read<NetworkSettings>(NET_KEY) ?? {}) }
}
export function setNetwork(n: Partial<NetworkSettings>) {
  mem.net = { ...getNetwork(), ...n }
  write(NET_KEY, mem.net)
}

export class NetworkError extends Error {
  kind: 'offline' | 'server' | 'timeout'
  constructor(kind: NetworkError['kind'], message: string) {
    super(message)
    this.kind = kind
  }
}

export function isOffline(): boolean {
  return getNetwork().offline || (typeof navigator !== 'undefined' && navigator.onLine === false)
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
function latency(): number {
  const slow = getNetwork().speed === 'slow'
  return slow ? 1800 + Math.random() * 1400 : 280 + Math.random() * 320
}

/** Read with network delay. Offline → resolves with the saved copy and `fromCache: true` (previously viewed info stays usable). */
export async function fetchState(): Promise<{ state: AppState; fromCache: boolean }> {
  if (isOffline()) return { state: serverState(), fromCache: true }
  await sleep(latency() * 0.6)
  return { state: serverState(), fromCache: false }
}

/**
 * Perform a write. `fn` receives the freshest server state and returns the next state plus a result.
 * Domain errors thrown by `fn` propagate unchanged (with `state` attached when a partial write must persist,
 * e.g. a failed handover-code attempt is still counted).
 */
export async function mutate<R>(idemKey: string, fn: (s: AppState) => { state: AppState; result: R }): Promise<{ state: AppState; result: R }> {
  const idem = { ...(read<Record<string, unknown>>(IDEM_KEY) ?? {}), ...mem.idem }
  if (idemKey in idem) {
    // Same submission retried (double tap, retry after a timeout that actually succeeded): return the original outcome.
    return { state: serverState(), result: idem[idemKey] as R }
  }
  if (isOffline()) {
    await sleep(400)
    throw new NetworkError('offline', 'You’re offline. Nothing was sent — reconnect and try again.')
  }
  await sleep(latency())
  const net = getNetwork()
  if (net.failNext) {
    setNetwork({ failNext: false })
    throw new NetworkError('server', 'Sufra’s server didn’t respond. Nothing was saved — please try again.')
  }
  const current = serverState()
  let out: { state: AppState; result: R }
  try {
    out = fn(current)
  } catch (e) {
    const withState = e as { state?: AppState }
    if (withState.state) {
      mem.state = withState.state
      write(STORE_KEY, withState.state)
    }
    throw e
  }
  mem.state = out.state
  write(STORE_KEY, out.state)
  mem.idem = { ...idem, [idemKey]: out.result ?? true }
  write(IDEM_KEY, mem.idem)
  return out
}

export const newKey = () => Math.random().toString(36).slice(2) + Date.now().toString(36)
