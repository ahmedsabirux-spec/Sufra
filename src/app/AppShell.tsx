import type { ReactNode } from 'react'
import {
  Home,
  KeyRound,
  Compass,
  HandHeart,
  HeartHandshake,
  UserRound,
  LayoutDashboard,
  ClipboardList,
  Inbox,
  Bike,
  ListChecks,
  ShieldCheck,
  AlertOctagon,
  ArrowLeft,
  Globe,
  FlaskConical,
  Crown,
  Eye,
} from 'lucide-react'
import { accountName, isFounder } from '../lib/founder.ts'
import { useStore, useSession } from '../lib/store.tsx'
import { href, navigate } from '../lib/router.tsx'
import { useT } from '../lib/i18n.ts'
import { progressOf } from '../lib/domain.ts'
import { todayIso, ROLE_LABEL } from '../lib/seed.ts'
import type { Role } from '../lib/types.ts'
import { Avatar, IconButton, NetworkBanner, Toasts, cx } from '../components/ui.tsx'
import { Logo, Mark } from '../components/Brand.tsx'

type Tab = { to: string; label: string; icon: typeof Home; match: string[]; badge?: number }

export function useTabs(): Tab[] {
  const { session, state } = useStore()
  const today = todayIso()
  if (!session)
    return [
      { to: '/app/explore', label: 'Needs', icon: Compass, match: ['explore', 'r'] },
      { to: '/app/impact', label: 'Impact', icon: HeartHandshake, match: ['impact'] },
      { to: '/app/welcome', label: 'Log in', icon: KeyRound, match: ['welcome'] },
      { to: '/app/welcome?mode=join', label: 'Join', icon: UserRound, match: ['join'] },
    ]
  const id = session.actorId
  if (session.role === 'donor') {
    const act = state.contributions.filter((c) => {
      if (c.donorId !== id) return false
      const req = state.requests.find((r) => r.id === c.requestId)!
      return c.status === 'clarification' || (c.status === 'accepted' && req.date >= today) || (c.requestChangedSincePledge && ['pending', 'accepted'].includes(c.status))
    }).length
    return [
      { to: '/app/home', label: 'Home', icon: Home, match: ['home'] },
      { to: '/app/explore', label: 'Explore', icon: Compass, match: ['explore', 'r'] },
      { to: '/app/giving', label: 'My giving', icon: HandHeart, match: ['giving', 'c'], badge: act },
      { to: '/app/impact', label: 'Impact', icon: HeartHandshake, match: ['impact'] },
      { to: '/app/profile', label: 'Profile', icon: UserRound, match: ['profile', 'install'] },
    ]
  }
  if (session.role === 'organization') {
    const reqIds = new Set(state.requests.filter((r) => r.orgId === id).map((r) => r.id))
    const review = state.contributions.filter((c) => reqIds.has(c.requestId) && (c.status === 'pending' || c.status === 'clarification')).length
    const overdue = state.requests.filter((r) => reqIds.has(r.id)).reduce((n, r) => n + progressOf(state, r, today).overdueHandovers, 0)
    const volApps = state.volunteers.filter((v) => v.memberships?.some((m) => m.orgId === id && m.status === 'pending')).length
    return [
      { to: '/app/overview', label: 'Overview', icon: LayoutDashboard, match: ['overview'] },
      { to: '/app/requests', label: 'Requests', icon: ClipboardList, match: ['requests'] },
      { to: '/app/contributions', label: 'Contributions', icon: Inbox, match: ['contributions', 'c'], badge: review + overdue },
      { to: '/app/volunteers', label: 'Volunteers', icon: Bike, match: ['volunteers', 'distribution'], badge: volApps },
      { to: '/app/profile', label: 'Profile', icon: UserRound, match: ['profile', 'install'] },
    ]
  }
  if (session.role === 'volunteer') {
    const vol = state.volunteers.find((v) => v.id === id)
    const ok = new Set((vol?.memberships ?? []).filter((m) => m.status === 'approved').map((m) => m.orgId))
    const openTasks = state.tasks.filter((t) => t.status === 'open' && ok.has(t.orgId)).length
    return [
      { to: '/app/tasks', label: 'Tasks', icon: Bike, match: ['tasks'], badge: openTasks },
      { to: '/app/explore', label: 'Explore', icon: Compass, match: ['explore', 'r'] },
      { to: '/app/profile', label: 'Profile', icon: UserRound, match: ['profile', 'install'] },
    ]
  }
  const pending = state.organizations.filter((o) => o.verification === 'pending').length
  const issues = state.issues.filter((i) => !i.resolved).length
  const founder = isFounder(state, session)
  return [
    { to: '/app/admin', label: 'Overview', icon: ListChecks, match: ['admin'] },
    ...(founder ? [{ to: '/app/manage', label: 'Manage', icon: Crown, match: ['manage'] }] : []),
    { to: '/app/verification', label: 'Verification', icon: ShieldCheck, match: ['verification'], badge: pending },
    { to: '/app/issues', label: 'Issues', icon: AlertOctagon, match: ['issues', 'c'], badge: issues },
    { to: '/app/profile', label: 'Profile', icon: UserRound, match: ['profile', 'install'] },
  ]
}

export const HOME_FOR: Record<Role, string> = { donor: '/app/home', organization: '/app/overview', volunteer: '/app/tasks', admin: '/app/admin' }

export function AppShell({ section, children }: { section: string; children: ReactNode }) {
  const { session, name } = useSession()
  const { state, lang, setLang } = useStore()
  const tabs = useTabs()
  const t = useT()
  const active = (tab: Tab) => tab.match.includes(section)
  const org = session?.role === 'organization' ? state.organizations.find((o) => o.id === session.actorId) : null

  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[80] focus:rounded-full focus:bg-amber focus:px-4 focus:py-2 focus:font-semibold focus:text-ink">
        Skip to content
      </a>
      {/* Desktop sidebar */}
      <aside className="on-dark sticky top-0 hidden h-dvh flex-col bg-evergreen text-on-dark lg:flex">
        <div className="px-6 pt-6 pb-4">
          <Logo onDark to={session ? HOME_FOR[session.role] : '/'} />
        </div>
        {session && (
          <a href={href('/app/profile')} className="mx-4 flex items-center gap-3 rounded-2xl bg-white/7 p-3 ring-1 ring-white/10 hover:bg-white/12">
            <Avatar name={name} tone={org?.tone ?? '#9A4A22'} size={40} square={!!org} />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{name}</span>
              <span className="block t-caption !text-on-dark-2">{session.role === 'admin' && isFounder(state, session) ? 'Founder · all permissions' : ROLE_LABEL[session.role]}{org ? ` · ${org.verification === 'verified' ? 'Verified' : org.verification === 'pending' ? 'Verification pending' : 'Verification declined'}` : ''}</span>
            </span>
          </a>
        )}
        {!session && (
          <div className="mx-4 grid gap-2 rounded-2xl bg-white/7 p-3 ring-1 ring-white/10">
            <p className="t-small !text-on-dark-2">You’re browsing as a guest. Log in or join to pledge meals, volunteer or post needs.</p>
            <a href={href('/app/welcome?mode=join')} className="inline-flex min-h-11 items-center justify-center rounded-full bg-amber px-4 font-display font-semibold text-ink hover:bg-amber-strong">Create an account</a>
            <a href={href('/app/welcome')} className="inline-flex min-h-11 items-center justify-center rounded-full px-4 font-semibold text-on-dark ring-1 ring-white/25 hover:bg-white/8">Log in</a>
          </div>
        )}
        <nav aria-label="App" className="mt-5 flex-1 px-3">
          <ul className="grid gap-1">
            {tabs.map((tab) => (
              <li key={tab.to}>
                <a
                  href={href(tab.to)}
                  aria-current={active(tab) ? 'page' : undefined}
                  className={cx(
                    'flex min-h-12 items-center gap-3 rounded-2xl px-4 text-[15px] font-medium transition-colors',
                    active(tab) ? 'bg-canvas text-evergreen' : 'text-on-dark-2 hover:bg-white/8 hover:text-on-dark',
                  )}
                >
                  <tab.icon className="size-5" aria-hidden />
                  <span className="flex-1">{t(tab.label)}</span>
                  {!!tab.badge && <span className={cx('grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-bold', active(tab) ? 'bg-amber text-ink' : 'bg-amber text-ink')}>{tab.badge}<span className="sr-only"> need attention</span></span>}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-2 p-4">
          <div className="flex items-center gap-2 rounded-2xl bg-white/6 px-3 py-2.5 t-caption !text-on-dark-2">
            <FlaskConical className="size-4 shrink-0 text-amber" aria-hidden /> Demo environment · sample data
          </div>
          <div className="flex items-center justify-between gap-2">
            <a href={href('/')} className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm text-on-dark-2 hover:bg-white/8 hover:text-on-dark">
              <Globe className="size-4" aria-hidden /> Website
            </a>
            <button onClick={() => setLang(lang === 'en' ? 'ur' : 'en')} className="min-h-10 rounded-full px-3 text-sm font-semibold text-on-dark-2 hover:bg-white/8" lang={lang === 'en' ? 'ur' : 'en'}>
              {lang === 'en' ? 'اردو' : 'English'}
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <FounderViewBar />
        <NetworkBanner />
        <main id="main" tabIndex={-1} className="flex-1 pb-[calc(84px+env(safe-area-inset-bottom))] lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile tab bar */}
      {tabs.length > 0 && (
        <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/96 pb-safe backdrop-blur-md lg:hidden">
          <ul className="mx-auto grid max-w-xl" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0,1fr))` }}>
            {tabs.map((tab) => (
              <li key={tab.to}>
                <a href={href(tab.to)} aria-current={active(tab) ? 'page' : undefined} className={cx('relative flex h-[68px] flex-col items-center justify-center gap-1 text-[11.5px] font-semibold', active(tab) ? 'text-evergreen' : 'text-ink-3')}>
                  <span className={cx('relative grid h-8 w-14 place-items-center rounded-full transition-colors', active(tab) && 'bg-green-soft')}>
                    <tab.icon className="size-[22px]" aria-hidden strokeWidth={active(tab) ? 2.3 : 1.9} />
                    {!!tab.badge && (
                      <span className="absolute -top-1 end-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-clay px-1 text-[10px] font-bold text-white ring-2 ring-surface">
                        {tab.badge}
                        <span className="sr-only"> need attention</span>
                      </span>
                    )}
                  </span>
                  {t(tab.label)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <Toasts />
    </div>
  )
}

/** Shown while the founder is using the app as another account. */
function FounderViewBar() {
  const { session, state, signIn } = useStore()
  if (!session?.founder) return null
  const back = () => {
    signIn('admin', session.founder!.actorId)
    setTimeout(() => navigate('/app/manage', { replace: true }), 0)
  }
  return (
    <div role="status" className="sticky top-0 z-50 flex flex-wrap items-center gap-x-3 gap-y-1.5 bg-amber px-4 py-2 text-ink sm:px-6">
      <Eye className="size-4.5 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 t-small font-semibold">
        Founder view: you’re using Sufra as {accountName(state, session.role, session.actorId)}. Anything you do is recorded as this account.
      </p>
      <button onClick={back} className="min-h-10 rounded-full bg-evergreen px-4 text-sm font-semibold text-white hover:bg-green">
        Return to founder
      </button>
    </div>
  )
}

/** Standard app page: compact mobile header with back + actions; editorial title on desktop. */
export function AppPage({
  title,
  subtitle,
  back,
  actions,
  children,
  wide,
  eyebrow,
}: {
  title: string
  subtitle?: ReactNode
  back?: string
  actions?: ReactNode
  children: ReactNode
  wide?: boolean
  eyebrow?: string
}) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/92 pt-safe backdrop-blur-md lg:hidden">
        <div className="flex h-14 items-center gap-1 px-2">
          {back ? (
            <IconButton label="Back" onClick={() => (history.length > 1 ? history.back() : navigate(back))}>
              <ArrowLeft className="size-5 rtl:rotate-180" aria-hidden />
            </IconButton>
          ) : (
            <span className="px-2">
              <Mark size={30} />
            </span>
          )}
          <p className="min-w-0 flex-1 truncate px-1 t-title text-evergreen" aria-hidden>
            {title}
          </p>
          <div className="flex items-center gap-1 pe-1">{actions}</div>
        </div>
      </header>
      <div className={cx('mx-auto w-full px-4 pt-5 sm:px-6 lg:px-10 lg:pt-10', wide ? 'max-w-[1180px]' : 'max-w-[880px]')}>
        <div className="mb-6 lg:mb-8">
          {back && (
            <a href={href(back)} className="mb-3 hidden min-h-10 items-center gap-1.5 t-label text-green hover:underline lg:inline-flex">
              <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden /> Back
            </a>
          )}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              {eyebrow && <p className="t-eyebrow">{eyebrow}</p>}
              <h1 className="t-h1 text-evergreen">{title}</h1>
              {subtitle && <div className="mt-1.5 t-small text-ink-2">{subtitle}</div>}
            </div>
            {actions && <div className="hidden flex-wrap gap-2 lg:flex">{actions}</div>}
          </div>
        </div>
        {children}
      </div>
    </>
  )
}

/** Sticky bottom action bar for long forms — sits above the mobile tab bar. */
export function StickyActions({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-[calc(68px+env(safe-area-inset-bottom))] z-20 -mx-4 mt-8 border-t border-line bg-canvas/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:bottom-0 lg:mx-0 lg:rounded-2xl lg:border lg:px-4">
      <div className="flex items-center gap-2.5">{children}</div>
    </div>
  )
}
