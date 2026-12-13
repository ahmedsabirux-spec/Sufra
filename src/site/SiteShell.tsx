import { useState, type ReactNode } from 'react'
import { Menu, FlaskConical, ArrowRight } from 'lucide-react'
import { useStore, useSession } from '../lib/store.tsx'
import { href } from '../lib/router.tsx'
import { useT } from '../lib/i18n.ts'
import { LinkButton, NetworkBanner, Sheet, Toasts, cx } from '../components/ui.tsx'
import { LangToggle, Logo } from '../components/Brand.tsx'
import { ROLE_LABEL } from '../lib/seed.ts'

const NAV = [
  { to: '/explore', label: 'Explore meals', key: 'explore' },
  { to: '/how-it-works', label: 'How it works', key: 'how-it-works' },
  { to: '/organizations', label: 'Organizations', key: 'organizations' },
  { to: '/impact', label: 'Our impact', key: 'impact' },
]

export function SiteShell({ route, children, tone = 'canvas' }: { route: string; children: ReactNode; tone?: 'canvas' | 'dark' }) {
  const { lang, setLang } = useStore()
  const { session, name } = useSession()
  const t = useT()
  const [menu, setMenu] = useState(false)
  const dark = tone === 'dark'

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[80] focus:rounded-full focus:bg-amber focus:px-4 focus:py-2 focus:font-semibold focus:text-ink">
        Skip to content
      </a>
      <NetworkBanner />
      <div className={cx('border-b', dark ? 'border-white/10 bg-evergreen text-on-dark-2' : 'border-line bg-sunken/70 text-ink-2')}>
        <p className="mx-auto flex max-w-[1240px] items-center gap-2 px-5 py-1.5 text-[13px] sm:px-8">
          <FlaskConical className="size-3.5 shrink-0 text-amber-ink" aria-hidden />
          <span>
            <b className="font-semibold">{t('Demo environment')}.</b> Organizations, people and numbers on this site are sample data built for the BuildGood Buildathon — not real activity.
          </span>
        </p>
      </div>
      <header className={cx('sticky top-0 z-40 backdrop-blur-md', dark ? 'on-dark bg-evergreen/92 text-on-dark' : 'bg-canvas/90')}>
        <div className="mx-auto flex h-[72px] max-w-[1240px] items-center justify-between gap-4 px-5 sm:px-8">
          <Logo onDark={dark} />
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <a
                key={n.to}
                href={href(n.to)}
                aria-current={route === n.key ? 'page' : undefined}
                className={cx(
                  'relative rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors',
                  dark ? 'hover:bg-white/10' : 'hover:bg-sunken',
                  route === n.key && (dark ? 'text-amber' : 'text-green after:absolute after:inset-x-3.5 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-amber'),
                )}
              >
                {t(n.label)}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden xl:block">
              <LangToggle lang={lang} setLang={setLang} onDark={dark} />
            </div>
            <a
              href={href(session ? '/app' : '/app/welcome')}
              className={cx('hidden min-h-11 items-center rounded-full px-4 text-[15px] font-semibold md:inline-flex', dark ? 'hover:bg-white/10' : 'text-green hover:bg-green-soft')}
            >
              {session ? `Open app · ${name.split(' ')[0]}` : t('Sign in')}
            </a>
            <LinkButton href={href('/explore')} variant="give" className="hidden sm:inline-flex">
              {t('Contribute meals')}
            </LinkButton>
            <button onClick={() => setMenu(true)} className={cx('grid size-11 place-items-center rounded-full lg:hidden', dark ? 'hover:bg-white/10' : 'hover:bg-sunken')} aria-label="Open menu" aria-expanded={menu}>
              <Menu className="size-6" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <Sheet open={menu} onClose={() => setMenu(false)} title="Menu">
        <nav aria-label="Main" className="grid gap-1">
          {[{ to: '/', label: 'Home', key: '' }, ...NAV].map((n) => (
            <a key={n.to} href={href(n.to)} onClick={() => setMenu(false)} aria-current={route === n.key ? 'page' : undefined} className="flex min-h-13 items-center justify-between rounded-2xl px-4 text-lg font-semibold hover:bg-sunken aria-[current=page]:bg-green-soft aria-[current=page]:text-green">
              {t(n.label)} <ArrowRight className="size-5 text-ink-3 rtl:rotate-180" aria-hidden />
            </a>
          ))}
        </nav>
        <div className="mt-5 grid gap-2.5">
          <LinkButton href={href('/explore')} variant="give" size="lg" onClick={() => setMenu(false)}>
            {t('Contribute meals')}
          </LinkButton>
          <LinkButton href={href('/for-organizations')} variant="secondary" size="lg" onClick={() => setMenu(false)}>
            {t('For organizations')}
          </LinkButton>
          <LinkButton href={href(session ? '/app' : '/app/welcome')} variant="ghost" size="lg" onClick={() => setMenu(false)}>
            {session ? `Open the app (${ROLE_LABEL[session.role]})` : t('Sign in')}
          </LinkButton>
          <div className="mt-2 flex items-center justify-between rounded-2xl bg-sunken px-4 py-3">
            <span className="t-label">Language</span>
            <LangToggle lang={lang} setLang={setLang} />
          </div>
        </div>
      </Sheet>

      <main id="main" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <Toasts />
    </div>
  )
}

function SiteFooter() {
  const cols: [string, [string, string][]][] = [
    ['Give', [['Explore meals', '/explore'], ['How it works', '/how-it-works'], ['Food safety', '/how-it-works#safety'], ['Your contributions', '/app']]],
    ['Organizations', [['For organizations', '/for-organizations'], ['Get verified', '/for-organizations#verification'], ['Participating organizations', '/organizations'], ['Coordinator app', '/app/welcome']]],
    ['Sufra', [['Our impact', '/impact'], ['Design system', '/design-system'], ['Privacy', '/legal#privacy'], ['Terms', '/legal#terms']]],
  ]
  return (
    <footer className="on-dark bg-evergreen text-on-dark-2">
      <div className="h-2 stripe opacity-80" aria-hidden />
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[1.3fr_2fr]">
        <div>
          <Logo onDark />
          <p className="mt-4 max-w-sm font-display text-2xl text-on-dark">
            Goodness is better when shared.
          </p>
          <p className="mt-3 max-w-sm t-small">
            Sufra helps masjids, charities and community kitchens coordinate iftar meal donations, so food goes where it’s needed and everyone can see what arrived.
          </p>
          <a
            href="https://github.com/ahmedsabirux-spec/Sufra/releases/latest/download/Sufra.apk"
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-amber px-5 font-display font-semibold text-ink hover:bg-amber-strong"
          >
            Get the Android app (APK)
          </a>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {cols.map(([h, links]) => (
            <div key={h}>
              <h2 className="t-label text-on-dark">{h}</h2>
              <ul className="mt-3 grid gap-2 t-small">
                {links.map(([l, to]) => (
                  <li key={l}>
                    <a href={href(to)} className="hover:text-amber hover:underline">
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-5 py-6 t-caption !text-on-dark-2 sm:flex-row sm:justify-between sm:px-8">
          <p>
            Support: <span className="text-on-dark">help@sufra.example</span> (demo address) · Built during the BuildGood Ramadan Buildathon, Dec 2026.
          </p>
          <p>Food guidance adapted from the WHO Five Keys to Safer Food. Sufra does not inspect or certify food.</p>
          <p>
            Photos: free-licence stock from{' '}
            <a href="https://www.freepik.com" target="_blank" rel="noreferrer" className="underline hover:text-amber">
              Freepik
            </a>
            . People shown are models, not Sufra donors, volunteers or recipients.
          </p>
        </div>
      </div>
    </footer>
  )
}
