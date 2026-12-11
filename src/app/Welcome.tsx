import { useState } from 'react'
import { ArrowRight, HandHeart, Building2, Bike, ShieldCheck, Clock } from '../components/icons.tsx'
import { useStore } from '../lib/store.tsx'
import { navigate } from '../lib/router.tsx'
import type { Role } from '../lib/types.ts'
import { Art, type ArtKind } from '../art/MealArt.tsx'
import { Avatar, Button, Callout, VerifiedMark, cx } from '../components/ui.tsx'
import { Logo } from '../components/Brand.tsx'
import { HOME_FOR } from './AppShell.tsx'

const SLIDES: [ArtKind, string, string][] = [
  ['table', 'Every table is set together', 'Masjids and kitchens post the iftar meals they need. You fill part of it.'],
  ['box', 'Give what you can manage', 'Ten boxes or a hundred — Sufra holds your share so nobody over-gives.'],
  ['handover', 'See it reach the table', 'The organization confirms receipt with your handover code. That’s when it counts.'],
]

const ROLES: { role: Role; title: string; body: string; icon: typeof HandHeart }[] = [
  { role: 'donor', title: 'I want to give meals', body: 'Home cooks, restaurants, caterers and businesses', icon: HandHeart },
  { role: 'organization', title: 'I coordinate an organization', body: 'Masjids, charities and community kitchens', icon: Building2 },
  { role: 'volunteer', title: 'I can collect & deliver', body: 'Pick up food from donors near you', icon: Bike },
  { role: 'admin', title: 'Sufra team', body: 'Verification and oversight (demo)', icon: ShieldCheck },
]

export default function Welcome({ query }: { query: URLSearchParams }) {
  const { state, signIn, toast, sessionExpired } = useStore()
  const preRole = query.get('role') as Role | null
  const next = query.get('next')
  const [step, setStep] = useState<'intro' | 'role' | 'account'>(preRole ? 'account' : next || sessionExpired ? 'role' : 'intro')
  const [slide, setSlide] = useState(0)
  const [role, setRole] = useState<Role | null>(preRole)

  const accounts =
    role === 'donor'
      ? state.donors.map((d) => ({ id: d.id, name: d.name, sub: `${d.kind} · ${d.area}`, extra: d.about }))
      : role === 'organization'
        ? state.organizations.map((o) => ({ id: o.id, name: o.name, sub: `${o.coordinator} · ${o.kind}`, extra: <VerifiedMark org={o} />, tone: o.tone }))
        : role === 'volunteer'
          ? state.volunteers.map((v) => ({ id: v.id, name: v.name, sub: `${v.transport} · ${v.area}`, extra: 'Volunteer' }))
          : state.admins.map((a) => ({ id: a.id, name: a.name, sub: a.title, extra: 'Can verify organizations and resolve issues' }))

  const pick = (id: string, name: string) => {
    signIn(role!, id)
    toast(`Signed in as ${name}. This is a demo account — no password needed.`, 'info')
    navigate(next && role === 'donor' ? next : HOME_FOR[role!], { replace: true })
  }

  return (
    <div className="min-h-dvh bg-canvas">
      <div className="mx-auto flex min-h-dvh max-w-[1100px] flex-col px-5 pt-safe sm:px-8 lg:grid lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-16">
        <div className="flex items-center justify-between py-5 lg:absolute lg:top-6">
          <Logo />
        </div>

        {/* Visual column (desktop) / top (mobile intro) */}
        <div className={cx('relative lg:block', step === 'intro' ? 'block' : 'hidden')}>
          <div className="aspect-[4/3] overflow-hidden rounded-[14px] shadow-[var(--shadow-2)] lg:aspect-[4/5]">
            <Art kind={step === 'intro' ? SLIDES[slide][0] : role === 'organization' ? 'kitchen' : role === 'volunteer' ? 'volunteer' : 'table'} decorative />
          </div>
        </div>

        <div className="flex flex-1 flex-col py-6 lg:py-24">
          {sessionExpired && (
            <div className="mb-5">
              <Callout tone="warning" icon={<Clock className="size-5" aria-hidden />} title="Your session expired">
                Sign in again to continue. Anything you hadn’t submitted was kept as a draft on this device.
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
                  <span key={i} className={cx('h-2 rounded-full transition-all', i === slide ? 'w-8 bg-evergreen' : 'w-2 bg-line-strong')} />
                ))}
              </div>
              <div className="mt-auto flex items-center justify-between gap-3 pt-10 lg:mt-10">
                <Button variant="quiet" onClick={() => setStep('role')}>
                  Skip
                </Button>
                <Button size="lg" onClick={() => (slide < SLIDES.length - 1 ? setSlide(slide + 1) : setStep('role'))}>
                  {slide < SLIDES.length - 1 ? 'Next' : 'Get started'} <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
                </Button>
              </div>
            </div>
          )}

          {step === 'role' && (
            <div className="animate-rise">
              <h1 className="t-h1 text-evergreen">How will you use Sufra?</h1>
              <p className="mt-2 t-body text-ink-2">Each role gets its own app. You can switch any time from Profile.</p>
              <ul className="mt-6 grid gap-3">
                {ROLES.map((r) => (
                  <li key={r.role}>
                    <button
                      onClick={() => {
                        setRole(r.role)
                        setStep('account')
                      }}
                      className="flex min-h-20 w-full items-center gap-4 rounded-[14px] border-[1.5px] border-line bg-surface p-4 text-start transition-colors hover:border-green hover:bg-green-soft/40"
                    >
                      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-green-soft text-green" aria-hidden>
                        <r.icon className="size-6" />
                      </span>
                      <span className="flex-1">
                        <span className="block t-title">{r.title}</span>
                        <span className="block t-small text-ink-3">{r.body}</span>
                      </span>
                      <ArrowRight className="size-5 text-ink-3 rtl:rotate-180" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {step === 'account' && role && (
            <div className="animate-rise">
              <button onClick={() => setStep('role')} className="mb-3 inline-flex min-h-10 items-center gap-1.5 t-label text-green hover:underline">
                <ArrowRight className="size-4 rotate-180 rtl:rotate-0" aria-hidden /> Change role
              </button>
              <h1 className="t-h1 text-evergreen">Choose a demo account</h1>
              <p className="mt-2 t-body text-ink-2">These are fictional sample accounts so judges can try every journey — no passwords, OTPs or approval waits.</p>
              <ul className="mt-6 grid gap-2.5">
                {accounts.map((a) => (
                  <li key={a.id}>
                    <button onClick={() => pick(a.id, a.name)} className="flex min-h-18 w-full items-center gap-3.5 rounded-[14px] border-[1.5px] border-line bg-surface p-3.5 text-start hover:border-green hover:bg-green-soft/40">
                      <Avatar name={a.name} tone={'tone' in a ? (a.tone as string) : '#9A4A22'} size={44} square={role === 'organization'} />
                      <span className="min-w-0 flex-1">
                        <span className="block t-title">{a.name}</span>
                        <span className="block t-small text-ink-3">{a.sub}</span>
                        <span className="mt-1 block t-caption">{a.extra}</span>
                      </span>
                      <ArrowRight className="size-5 shrink-0 text-green rtl:rotate-180" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-5 t-caption">Tip: open a second tab as another role — updates sync between tabs.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
