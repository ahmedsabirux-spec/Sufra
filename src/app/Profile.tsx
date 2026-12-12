import { useEffect, useState } from 'react'
import { Download, Globe, LogOut, RotateCcw, Smartphone, Wifi, WifiOff, Gauge, ServerCrash, Clock, Repeat, Lock, Check, Share } from 'lucide-react'
import { useStore, useSession } from '../lib/store.tsx'
import { href, navigate } from '../lib/router.tsx'
import { ROLE_LABEL } from '../lib/seed.ts'
import { Avatar, Button, Callout, LinkButton, SectionHead, VerifiedMark, cx } from '../components/ui.tsx'
import { LangToggle } from '../components/Brand.tsx'
import { AppPage } from './AppShell.tsx'

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let deferred: BIPEvent | null = null
if (typeof window !== 'undefined')
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as BIPEvent
  })

export function useInstall() {
  const [canPrompt, setCanPrompt] = useState(!!deferred)
  const standalone = typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true)
  useEffect(() => {
    const on = () => setCanPrompt(true)
    window.addEventListener('beforeinstallprompt', on)
    return () => window.removeEventListener('beforeinstallprompt', on)
  }, [])
  const prompt = async () => {
    if (!deferred) return false
    await deferred.prompt()
    const r = await deferred.userChoice
    deferred = null
    setCanPrompt(false)
    return r.outcome === 'accepted'
  }
  return { canPrompt, standalone, prompt }
}

export function Profile() {
  const { state, network, setNetwork, resetDemo, signOut, lang, setLang, toast } = useStore()
  const { session, name } = useSession()
  const [confirmReset, setConfirmReset] = useState(false)
  const org = session?.role === 'organization' ? state.organizations.find((o) => o.id === session.actorId) : null
  const donor = session?.role === 'donor' ? state.donors.find((d) => d.id === session.actorId) : null
  const { standalone } = useInstall()

  return (
    <AppPage title="Profile & settings" wide>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-6">
          <section className="flex items-center gap-4 rounded-[24px] border border-line bg-surface p-5">
            <Avatar name={name} tone={org?.tone ?? '#9A4A22'} size={64} square={!!org} />
            <div className="min-w-0">
              <h2 className="t-h3 text-evergreen">{name}</h2>
              <p className="t-small text-ink-2">
                {ROLE_LABEL[session!.role]}
                {donor ? ` · ${donor.kind} · ${donor.area}` : org ? ` · ${org.coordinator}` : ''}
              </p>
              {org && <div className="mt-2"><VerifiedMark org={org} withNote /></div>}
            </div>
          </section>

          <section className="rounded-[24px] border border-line bg-surface p-5">
            <SectionHead title="Account" />
            <div className="grid gap-2">
              <LinkButton href={href('/app/welcome')} variant="secondary" className="justify-start">
                <Repeat className="size-4.5" aria-hidden /> Log in as another account
              </LinkButton>
              <Button
                variant="quiet"
                className="justify-start"
                onClick={() => {
                  signOut()
                  navigate('/', { replace: true })
                }}
              >
                <LogOut className="size-4.5" aria-hidden /> Log out
              </Button>
            </div>
            <p className="mt-3 t-caption">Accounts in this demo are stored in this browser’s simulated backend with hashed passwords. The production build moves sign-in to Supabase Auth.</p>
          </section>

          <section className="rounded-[24px] border border-line bg-surface p-5">
            <SectionHead title="Language" />
            <div className="flex items-center justify-between gap-3">
              <p className="t-small text-ink-2">Navigation, statuses and meal cards are available in Urdu.</p>
              <LangToggle lang={lang} setLang={setLang} />
            </div>
          </section>

          <section className="rounded-[24px] border border-line bg-surface p-5">
            <SectionHead title="Install Sufra" />
            {standalone ? (
              <p className="flex items-center gap-2 t-small text-success">
                <Check className="size-4.5" aria-hidden /> You’re using the installed app.
              </p>
            ) : (
              <LinkButton href={href('/app/install')} variant="secondary">
                <Smartphone className="size-4.5" aria-hidden /> Add to home screen
              </LinkButton>
            )}
          </section>

          <section className="rounded-[24px] border border-line bg-surface p-5">
            <SectionHead title="Privacy" />
            <ul className="grid gap-2 t-small text-ink-2">
              <li className="flex gap-2"><Lock className="mt-0.5 size-4 shrink-0 text-green" aria-hidden /> Your contact note is only visible to organizations receiving your contribution.</li>
              <li className="flex gap-2"><Lock className="mt-0.5 size-4 shrink-0 text-green" aria-hidden /> Sufra never asks for details of the people receiving meals.</li>
            </ul>
            <a href={href('/legal#privacy')} className="mt-3 inline-flex min-h-10 items-center t-label text-green hover:underline">Read the privacy commitments</a>
          </section>
        </div>

        <section aria-labelledby="sim-h" className="h-fit rounded-[24px] border-2 border-dashed border-amber/60 bg-amber-soft/50 p-5">
          <h2 id="sim-h" className="t-h3 text-evergreen">Demo tools for judges</h2>
          <p className="mt-1 t-small text-ink-2">Simulate real-world conditions. Sufra’s demo backend behaves like a remote server: actions wait for a response, fail safely, and never show success unless saved.</p>
          <div className="mt-5 grid gap-3">
            <Toggle icon={network.offline ? <WifiOff /> : <Wifi />} title="Offline mode" body="Saved requests stay viewable; actions fail with a retry and nothing is sent." on={network.offline} onChange={(v) => setNetwork({ offline: v })} />
            <Toggle icon={<Gauge />} title="Slow connection" body="Every action takes 2–3 seconds, like weak 3G at iftar time." on={network.speed === 'slow'} onChange={(v) => setNetwork({ speed: v ? 'slow' : 'normal' })} />
            <Toggle icon={<ServerCrash />} title="Fail the next action" body="The next save returns a server error so you can test Retry (no duplicates)." on={network.failNext} onChange={(v) => setNetwork({ failNext: v })} />
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  signOut(true)
                  navigate('/app/welcome', { replace: true })
                }}
              >
                <Clock className="size-4" aria-hidden /> Simulate session expiry
              </Button>
              {confirmReset ? (
                <span className="inline-flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="danger"
                    autoFocus
                    onClick={() => {
                      resetDemo()
                      setConfirmReset(false)
                      toast('Demo data reset to the starting sample.', 'info')
                    }}
                  >
                    Yes, reset everything
                  </Button>
                  <Button size="sm" variant="quiet" onClick={() => setConfirmReset(false)}>
                    Keep
                  </Button>
                </span>
              ) : (
                <Button variant="secondary" size="sm" onClick={() => setConfirmReset(true)}>
                  <RotateCcw className="size-4" aria-hidden /> Reset demo data
                </Button>
              )}
            </div>
            <p className="t-caption">Tip: open a second browser tab as another role. Pledges, decisions and confirmations sync between tabs.</p>
          </div>
        </section>
      </div>
    </AppPage>
  )
}

function Toggle({ icon, title, body, on, onChange }: { icon: React.ReactNode; title: string; body: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={cx('flex min-h-16 items-start gap-3 rounded-2xl border p-3.5 transition-colors', on ? 'border-evergreen bg-surface' : 'border-line bg-surface/70')}>
      <span className="mt-0.5 text-ink-2 [&>svg]:size-5" aria-hidden>
        {icon}
      </span>
      <span className="flex-1">
        <span className="block t-title">{title}</span>
        <span className="block t-small text-ink-3">{body}</span>
      </span>
      <input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden className={cx('relative mt-1 h-7 w-12 shrink-0 rounded-full transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-amber-strong', on ? 'bg-green' : 'bg-line-strong')}>
        <span className={cx('absolute top-1 size-5 rounded-full bg-white shadow transition-[inset-inline-start]', on ? 'start-6' : 'start-1')} />
      </span>
    </label>
  )
}

export function Install() {
  const { canPrompt, standalone, prompt } = useInstall()
  const { toast } = useStore()
  const ios = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)
  return (
    <AppPage title="Install Sufra" back="/app/profile">
      <div className="rounded-[28px] bg-evergreen p-6 text-on-dark on-dark">
        <Smartphone className="size-10 text-amber" aria-hidden />
        <h2 className="mt-3 t-h2">Sufra on your home screen</h2>
        <p className="mt-2 t-small text-on-dark-2">Sufra is a Progressive Web App: it installs from the browser, opens full-screen like an app, and keeps the pages you’ve viewed available offline. It is not an App Store download.</p>
      </div>
      <div className="mt-6 space-y-4">
        {standalone ? (
          <Callout tone="success" title="Already installed">You’re using Sufra from your home screen.</Callout>
        ) : canPrompt ? (
          <Button size="lg" variant="give" onClick={async () => toast((await prompt()) ? 'Installed. Open Sufra from your home screen.' : 'Install cancelled.', 'info')}>
            <Download className="size-5" aria-hidden /> Install Sufra
          </Button>
        ) : (
          <ol className="grid gap-3">
            {(ios
              ? [
                  [Share, 'Tap the Share button in Safari'],
                  [Download, 'Choose “Add to Home Screen”'],
                  [Check, 'Tap “Add” — Sufra appears with its icon'],
                ]
              : [
                  [Globe, 'Open this page in Chrome or Edge (not inside another app’s viewer)'],
                  [Download, 'Tap the menu ⋮ then “Install app” or “Add to Home screen”'],
                  [Check, 'Open Sufra from your home screen'],
                ]
            ).map(([Icon, t], i) => (
              <li key={i} className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4">
                <span className="grid size-10 place-items-center rounded-full bg-green-soft text-green">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="t-title">{t as string}</span>
              </li>
            ))}
          </ol>
        )}
        <p className="t-caption">Installation needs the app to be served from its own web address over HTTPS (e.g. the Replit deployment). Inside the Claude preview, installing isn’t available.</p>
      </div>
    </AppPage>
  )
}
