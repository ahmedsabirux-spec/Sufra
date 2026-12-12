import { useState, type FormEvent } from 'react'
import { ArrowRight, HandHeart, Building2, Bike, Clock, KeyRound, Eye } from 'lucide-react'
import { useStore, useMutation } from '../lib/store.tsx'
import { href, navigate } from '../lib/router.tsx'
import type { Role } from '../lib/types.ts'
import { login } from '../lib/accounts.ts'
import { DEMO_LOGINS, DEMO_PASSWORD } from '../lib/seed.ts'
import { Art, type ArtKind } from '../art/MealArt.tsx'
import { Button, Callout, ErrorSummary, Field, inputCls, cx } from '../components/ui.tsx'
import { Logo } from '../components/Brand.tsx'
import { HOME_FOR } from './AppShell.tsx'

const SLIDES: [ArtKind, string, string][] = [
  ['table', 'Every table is set together', 'Masjids and kitchens post the iftar meals they need. You fill part of it.'],
  ['box', 'Give what you can manage', 'Ten boxes or a hundred — Sufra holds your share so nobody over-gives.'],
  ['handover', 'See it reach the table', 'The organization confirms receipt with your handover code. That’s when it counts.'],
]

export const JOIN_ROLES: { role: Exclude<Role, 'admin'>; title: string; body: string; icon: typeof HandHeart }[] = [
  { role: 'donor', title: 'I want to give meals', body: 'Home cooks, restaurants, caterers and businesses', icon: HandHeart },
  { role: 'volunteer', title: 'I can collect and deliver', body: 'Pick up food for organizations near you', icon: Bike },
  { role: 'organization', title: 'I coordinate an organization', body: 'Masjids, charities and community kitchens · needs verification', icon: Building2 },
]

const ROLE_GROUP: Record<Role, string> = { donor: 'Donors', organization: 'Organizations', volunteer: 'Volunteers', admin: 'Sufra team' }

export default function Welcome({ query }: { query: URLSearchParams }) {
  const { state, signIn, toast, sessionExpired, session } = useStore()
  const next = query.get('next')
  const [step, setStep] = useState<'intro' | 'login' | 'join'>(query.get('mode') === 'join' ? 'join' : next || sessionExpired || session || query.get('role') ? 'login' : 'intro')
  const [slide, setSlide] = useState(0)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [tried, setTried] = useState(false)
  const m = useMutation()
  const preRole = query.get('role') as Role | null

  const finish = (r: { role: Role; actorId: string }, label: string) => {
    signIn(r.role, r.actorId)
    toast(`Signed in as ${label}.`, 'success')
    const ok = next && (r.role === 'donor' || !next.includes('/give'))
    // Let the new session render before routing, or a protected route would bounce back here.
    setTimeout(() => navigate(ok ? next! : HOME_FOR[r.role], { replace: true }), 0)
  }

  const submit = async (e?: FormEvent, override?: { email: string; label: string }) => {
    e?.preventDefault()
    setTried(true)
    const em = override?.email ?? email
    const pw = override ? DEMO_PASSWORD : password
    if (!override && (!em.trim() || !pw)) return
    const r = await m.run((s) => ({ state: s, result: login(s, em, pw) }), { retry: true })
    if (r) {
      const acc = DEMO_LOGINS.find((d) => d.email === em.trim().toLowerCase())
      const actorName =
        r.role === 'donor' ? state.donors.find((d) => d.id === r.actorId)?.name : r.role === 'organization' ? state.organizations.find((d) => d.id === r.actorId)?.name : r.role === 'volunteer' ? state.volunteers.find((d) => d.id === r.actorId)?.name : state.admins.find((d) => d.id === r.actorId)?.name
      finish(r, actorName ?? acc?.label ?? em)
    }
  }

  const fieldErrs = tried && !m.pending ? [!email.trim() && 'Enter your email address.', !password && 'Enter your password.'].filter(Boolean) as string[] : []
  const groups = (['donor', 'organization', 'volunteer', 'admin'] as Role[]).map((role) => ({ role, items: DEMO_LOGINS.filter((d) => d.role === role) }))
  const ordered = preRole ? [...groups.filter((g) => g.role === preRole), ...groups.filter((g) => g.role !== preRole)] : groups

  return (
    <div className="min-h-dvh bg-canvas">
      <div className="mx-auto flex min-h-dvh max-w-[1120px] flex-col px-5 pt-safe sm:px-8 lg:grid lg:grid-cols-[1fr_1fr] lg:items-start lg:gap-16">
        <div className="flex items-center justify-between py-5 lg:col-span-2">
          <Logo />
          <a href={href('/app/explore')} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 t-label text-green hover:bg-green-soft">
            Browse as a guest <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
          </a>
        </div>

        <div className={cx('relative lg:sticky lg:top-6 lg:block', step === 'intro' ? 'block' : 'hidden')}>
          <div className="group aspect-[4/3] overflow-hidden rounded-[32px] shadow-[var(--shadow-2)] lg:aspect-[4/5]">
            <Art kind={step === 'intro' ? SLIDES[slide][0] : 'table'} decorative />
          </div>
        </div>

        <div className="flex flex-1 flex-col pb-10 lg:pt-6">
          {sessionExpired && (
            <div className="mb-5">
              <Callout tone="warning" icon={<Clock className="size-5" aria-hidden />} title="Your session expired">
                Log in again to continue. Anything you hadn’t submitted was kept as a draft on this device.
              </Callout>
            </div>
          )}

          {step === 'intro' && (
            <div className="flex flex-1 flex-col" aria-roledescription="carousel" aria-label="Welcome to Sufra">
              <div aria-live="polite">
                <p className="t-eyebrow">
                  {slide + 1} of {SLIDES.length}
                </p>
                <h1 className="mt-2 t-hero text-evergreen">{SLIDES[slide][1]}</h1>
                <p className="mt-4 max-w-md t-lead text-ink-2">{SLIDES[slide][2]}</p>
              </div>
              <div className="mt-6 flex gap-2" aria-hidden>
                {SLIDES.map((_, i) => (
                  <span key={i} className={cx('h-2 rounded-full transition-all', i === slide ? 'w-8 bg-green' : 'w-2 bg-line-strong')} />
                ))}
              </div>
              <div className="mt-auto grid gap-3 pt-10 sm:grid-cols-2 lg:mt-10">
                {slide < SLIDES.length - 1 ? (
                  <>
                    <Button variant="secondary" size="lg" onClick={() => setStep('login')}>
                      Log in
                    </Button>
                    <Button size="lg" onClick={() => setSlide(slide + 1)}>
                      Next <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="secondary" size="lg" onClick={() => setStep('login')}>
                      I have an account
                    </Button>
                    <Button size="lg" variant="give" onClick={() => setStep('join')}>
                      Create an account
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}

          {step === 'join' && (
            <div className="animate-rise">
              <h1 className="t-h1 text-evergreen">How will you help?</h1>
              <p className="mt-2 t-body text-ink-2">Each role gets its own home, tabs and permissions. A person can hold one role per account.</p>
              <ul className="mt-6 grid gap-3">
                {JOIN_ROLES.map((r) => (
                  <li key={r.role}>
                    <a
                      href={href(`/app/join?role=${r.role}${next ? `&next=${encodeURIComponent(next)}` : ''}`)}
                      className="flex min-h-20 w-full items-center gap-4 rounded-[22px] border-[1.5px] border-line bg-surface p-4 text-start transition-colors hover:border-green hover:bg-green-soft/40"
                    >
                      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-green-soft text-green" aria-hidden>
                        <r.icon className="size-6" />
                      </span>
                      <span className="flex-1">
                        <span className="block t-title">{r.title}</span>
                        <span className="block t-small text-ink-3">{r.body}</span>
                      </span>
                      <ArrowRight className="size-5 text-ink-3 rtl:rotate-180" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-6 t-small text-ink-2">
                Already have an account?{' '}
                <button className="font-semibold text-green underline-offset-2 hover:underline" onClick={() => setStep('login')}>
                  Log in
                </button>
              </p>
            </div>
          )}

          {step === 'login' && (
            <div className="animate-rise">
              <h1 className="t-h1 text-evergreen">Log in to Sufra</h1>
              <p className="mt-2 t-body text-ink-2">{next ? 'Log in to continue where you left off.' : 'Donors, volunteers and organizations all log in here; Sufra opens the right home for your role.'}</p>
              <form onSubmit={submit} noValidate className="mt-6 grid gap-4">
                <ErrorSummary errors={fieldErrs.length ? fieldErrs : m.error ? [m.error] : []} title="We couldn’t log you in" />
                <Field label="Email" error={tried && !email.trim() ? 'Enter your email address.' : undefined}>
                  {(a) => <input {...a} type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />}
                </Field>
                <Field label="Password" error={tried && !password ? 'Enter your password.' : undefined}>
                  {(a) => (
                    <div className="relative">
                      <input {...a} type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={cx(inputCls, 'pe-24')} />
                      <button type="button" onClick={() => setShow(!show)} aria-pressed={show} className="absolute inset-y-1 end-1 inline-flex items-center gap-1.5 rounded-lg px-3 t-label text-green hover:bg-green-soft">
                        <Eye className="size-4" aria-hidden /> {show ? 'Hide' : 'Show'}
                      </button>
                    </div>
                  )}
                </Field>
                <Button type="submit" size="lg" loading={m.pending} loadingText="Checking…">
                  <KeyRound className="size-5" aria-hidden /> Log in
                </Button>
              </form>
              <p className="mt-4 t-small text-ink-2">
                New to Sufra?{' '}
                <button className="font-semibold text-green underline-offset-2 hover:underline" onClick={() => setStep('join')}>
                  Create an account
                </button>{' '}
                — donors and volunteers start right away; organizations are verified first.
              </p>

              <section aria-labelledby="demo-h" className="mt-9 rounded-[24px] border border-line bg-surface p-4 sm:p-5">
                <h2 id="demo-h" className="t-h3 text-evergreen">
                  Demo accounts for judges
                </h2>
                <p className="mt-1 t-small text-ink-2">
                  Fictional sample accounts, pre-verified so you never wait for email or approval. Password for all: <code className="rounded bg-sunken px-1.5 py-0.5 font-mono text-[0.9em] text-ink">{DEMO_PASSWORD}</code>
                </p>
                <div className="mt-4 grid gap-5">
                  {ordered.map((g) => (
                    <div key={g.role}>
                      <h3 className="t-label text-ink-3">{ROLE_GROUP[g.role]}</h3>
                      <ul className="mt-2 grid gap-2">
                        {g.items.map((d) => (
                          <li key={d.email}>
                            <button
                              onClick={() => {
                                setEmail(d.email)
                                setPassword(DEMO_PASSWORD)
                                submit(undefined, { email: d.email, label: d.label })
                              }}
                              disabled={m.pending}
                              className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-line px-3.5 py-2.5 text-start hover:border-green hover:bg-green-soft/40 disabled:opacity-60"
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block t-title">{d.label}</span>
                                <span className="block truncate t-caption">{d.email}</span>
                              </span>
                              <span className="shrink-0 t-label text-green">Log in</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
