import { useState, type ReactNode } from 'react'
import { Compass, LayoutDashboard, HeartHandshake, UserRound, RotateCcw, FlaskConical } from 'lucide-react'
import { useStore } from '../lib/store.tsx'
import { href } from '../lib/router.tsx'
import { cx, Toasts } from './ui.tsx'

export function Logo({ light }: { light?: boolean }) {
  return (
    <a href={href('/')} className="inline-flex items-center gap-2.5 rounded-lg" aria-label="Sufra home">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="9" fill={light ? '#F7F3E8' : '#153B33'} />
        <circle cx="16" cy="16" r="8.5" fill={light ? '#153B33' : '#F7F3E8'} />
        <circle cx="16" cy="16" r="4.2" fill="#E8A94A" />
      </svg>
      <span className={cx('font-display text-2xl font-semibold tracking-tight', light ? 'text-cream' : 'text-evergreen')}>Sufra</span>
    </a>
  )
}

export function useActor() {
  const { session, state } = useStore()
  if (!session) return { session: null, name: null as string | null }
  const name =
    session.role === 'organization'
      ? state.organizations.find((o) => o.id === session.actorId)?.name ?? null
      : state.donors.find((d) => d.id === session.actorId)?.name ?? null
  return { session, name }
}

export function Layout({ route, children }: { route: string[]; children: ReactNode }) {
  const { session, name } = useActor()
  const { resetDemo, toast } = useStore()
  const dashboard = session?.role === 'organization' ? '/org' : session?.role === 'donor' ? '/donor' : '/demo'
  const nav = [
    { to: '/explore', label: 'Explore needs', short: 'Explore', icon: Compass, match: ['explore', 'r'] },
    { to: dashboard, label: session?.role === 'organization' ? 'Organization' : 'My giving', short: 'Dashboard', icon: LayoutDashboard, match: ['org', 'donor', 'c'] },
    { to: '/impact', label: 'Impact', short: 'Impact', icon: HeartHandshake, match: ['impact'] },
  ]
  const active = (m: string[]) => m.includes(route[0] ?? '')

  const [confirmReset, setConfirmReset] = useState(false)
  const onReset = () => {
    resetDemo()
    setConfirmReset(false)
    toast('Demo data reset to the starting sample.', 'info')
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-amber focus:px-4 focus:py-2 focus:font-semibold focus:text-ink">
        Skip to content
      </a>
      {/* Demo disclosure — always visible */}
      <div className="bg-evergreen text-cream">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1.5 text-xs sm:text-sm">
          <p className="flex items-center gap-2">
            <FlaskConical className="size-4 shrink-0 text-amber" aria-hidden />
            <span>
              <strong className="font-semibold">Demo environment.</strong> Organizations, donors and numbers are sample data, not real activity.
            </span>
          </p>
          {confirmReset ? (
            <span className="flex shrink-0 items-center gap-1" role="group" aria-label="Confirm reset">
              <span className="hidden sm:inline">Clear your changes?</span>
              <button onClick={onReset} autoFocus className="min-h-8 rounded-md bg-amber px-2.5 font-semibold text-ink">Yes, reset</button>
              <button onClick={() => setConfirmReset(false)} className="min-h-8 rounded-md px-2 font-semibold text-cream hover:bg-white/10">Cancel</button>
            </span>
          ) : (
            <button onClick={() => setConfirmReset(true)} className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-md px-2 font-semibold text-amber hover:bg-white/10">
              <RotateCcw className="size-3.5" aria-hidden /> Reset
            </button>
          )}
        </div>
      </div>

      <header className="sticky top-0 z-30 border-b border-line bg-cream/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Logo />
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {nav.map((n) => (
              <a
                key={n.to + n.label}
                href={href(n.to)}
                aria-current={active(n.match) ? 'page' : undefined}
                className={cx(
                  'inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-[15px] font-semibold transition-colors',
                  active(n.match) ? 'bg-green-tint text-green' : 'text-ink/80 hover:bg-cream-200',
                )}
              >
                <n.icon className="size-4.5" aria-hidden /> {n.label}
              </a>
            ))}
          </nav>
          <a
            href={href('/demo')}
            className="inline-flex min-h-11 max-w-[55vw] items-center gap-2 rounded-xl border border-line bg-paper px-3 text-sm font-semibold hover:border-green/40"
            aria-label={session ? `Signed in as ${name}. Switch demo account` : 'Try the demo — choose a role'}
          >
            <UserRound className="size-4.5 shrink-0 text-green" aria-hidden />
            <span className="truncate">{session ? name : 'Try the demo'}</span>
            {session && (
              <span className="hidden rounded-full bg-amber-tint px-2 py-0.5 text-[11px] text-amber-ink sm:inline">
                {session.role === 'organization' ? 'Organization' : 'Donor'}
              </span>
            )}
          </a>
        </div>
        <div className="sufra-stripe opacity-70" aria-hidden />
      </header>

      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 md:pb-16">
        {children}
      </main>

      <footer className="hidden border-t border-line bg-cream-200/50 md:block">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-sm text-muted">
          <p>
            <span className="font-display font-semibold text-evergreen">Sufra</span> — Goodness is better when shared. Built for the BuildGood Ramadan Buildathon.
          </p>
          <p>Food-handling guidance adapted from the WHO Five Keys to Safer Food. Not a certification.</p>
        </div>
      </footer>

      {/* Mobile bottom navigation */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <ul className="grid grid-cols-3">
          {nav.map((n) => (
            <li key={n.to + n.short}>
              <a
                href={href(n.to)}
                aria-current={active(n.match) ? 'page' : undefined}
                className={cx('flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold', active(n.match) ? 'text-green' : 'text-muted')}
              >
                <span className={cx('grid h-7 w-12 place-items-center rounded-full', active(n.match) && 'bg-green-tint')}>
                  <n.icon className="size-5" aria-hidden />
                </span>
                {n.short}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <Toasts />
    </div>
  )
}
