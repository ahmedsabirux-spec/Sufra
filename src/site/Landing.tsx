import { ArrowRight, BadgeCheck, HandHeart, ShieldCheck, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store.tsx'
import { impactOf, progressOf } from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { href } from '../lib/router.tsx'
import { fmtDate, fmtNum, fmtWindow } from '../lib/format.ts'
import { useT } from '../lib/i18n.ts'
import { Art, ART_FOR_MEAL, type ArtKind } from '../art/MealArt.tsx'
import { MealCard, OrgCard } from '../components/cards.tsx'
import { Badge, LinkButton, PlateTable, cx } from '../components/ui.tsx'

export function useOpenNeeds() {
  const { state } = useStore()
  const today = todayIso()
  return state.requests
    .map((r) => ({ r, p: progressOf(state, r, today) }))
    .filter((x) => x.p.status === 'open')
    .sort((a, b) => Number(b.p.urgent) - Number(a.p.urgent) || a.r.date.localeCompare(b.r.date) || b.p.remaining - a.p.remaining)
}

export default function Landing() {
  const { state, lang } = useStore()
  const t = useT()
  const today = todayIso()
  const open = useOpenNeeds()
  const feature = open.find((x) => x.r.mealType === 'Packed iftar box') ?? open[0]
  const needed = open.reduce((n, x) => n + x.p.remaining, 0)
  const impact = impactOf(state)
  const orgs = state.organizations.filter((o) => o.verification === 'verified')

  return (
    <>
      {/* ---------------------------------------------------------------- Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 pt-10 pb-16 sm:px-8 lg:grid-cols-[1.02fr_1fr] lg:gap-14 lg:pt-16 lg:pb-24">
          <div className="animate-rise">
            <p className="t-eyebrow">Ramadan iftar, coordinated</p>
            <h1 className="mt-3 t-display text-evergreen">
              {t('Every table is set')
                .split(' ')
                .map((w, i) => (
                  <span key={i} className="word" style={{ animationDelay: `${120 + i * 90}ms` }}>
                    {w}&nbsp;
                  </span>
                ))}
              <em className="word text-clay" style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1', animationDelay: '560ms' }}>
                {t('together')}
                {lang === 'en' && '.'}
              </em>
            </h1>
            <p className="mt-6 max-w-xl t-lead text-ink-2">
              {lang === 'ur'
                ? t('heroLead')
                : 'Masjids and community kitchens post the iftar meals they need. You bring part of it — ten boxes or a hundred — and we show you when it reaches the table.'}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href={href('/explore')} variant="give" size="lg" className="glow-cta">
                {t('Contribute meals')} <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
              </LinkButton>
              <LinkButton href={href('/for-organizations')} variant="secondary" size="lg">
                {t('For organizations')}
              </LinkButton>
            </div>
            <ul className="mt-9 grid gap-3 t-small text-ink-2 sm:grid-cols-3">
              {[
                [BadgeCheck, 'Verified organizations only'],
                [Users, 'Give part of a need'],
                [ShieldCheck, 'Counted only when received'],
              ].map(([Icon, label]) => (
                <li key={label as string} className="flex items-center gap-2">
                  <Icon className="size-5 shrink-0 text-green" aria-hidden />
                  {label as string}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <div className="relative aspect-[5/4] overflow-hidden rounded-[36px] shadow-[var(--shadow-2)] ring-1 ring-black/5 animate-fade">
              <div className="kenburns h-full w-full">
                <Art kind="table" alt="A Ramadan iftar spread of dishes, dates and drinks on a table" />
              </div>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-evergreen/45 via-transparent to-transparent" aria-hidden />
            </div>
            <div className="floaty absolute end-4 top-4 hidden items-center gap-2 rounded-full bg-surface/95 px-3.5 py-2 t-small font-semibold text-evergreen shadow-[var(--shadow-2)] ring-1 ring-line backdrop-blur sm:flex" aria-hidden>
              <span className="live-dot size-2 rounded-full bg-success" /> 50 boxes received · G-9
            </div>
            <div className="floaty-late absolute end-10 top-20 hidden items-center gap-2 rounded-full bg-amber px-3.5 py-2 t-small font-semibold text-ink shadow-[var(--shadow-2)] lg:flex" aria-hidden>
              Handover code 4821 confirmed
            </div>
            {feature && (
              <a
                href={href(`/r/${feature.r.id}`)}
                className="group relative mx-3 -mt-24 block rounded-[26px] bg-surface/95 p-4 shadow-[var(--shadow-2)] ring-1 ring-line backdrop-blur sm:absolute sm:-bottom-10 sm:-start-8 sm:mx-0 sm:mt-0 sm:w-[360px] sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="clay">Live need · sample</Badge>
                  <span className="t-caption">{fmtDate(feature.r.date, today, { short: true })}, {fmtWindow(feature.r.windowStart, feature.r.windowEnd)}</span>
                </div>
                <p className="mt-2 t-title text-evergreen group-hover:underline">{feature.r.title}</p>
                <p className="t-meta">{state.organizations.find((o) => o.id === feature.r.orgId)!.name}</p>
                <div className="mt-3">
                  <PlateTable p={feature.p} compact />
                </div>
                <p className="mt-3 flex items-baseline justify-between">
                  <span className="t-small text-ink-2">Still needed</span>
                  <span>
                    <span className="t-metric text-3xl text-evergreen"><CountUp to={feature.p.remaining} /></span>
                    <span className="t-small text-ink-3"> / {fmtNum(feature.p.needed)}</span>
                  </span>
                </p>
              </a>
            )}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Live activity ticker (sample) */}
      <LiveTicker />

      {/* ---------------------------------------------------------------- How it works */}
      <section aria-labelledby="how" className="border-y border-line bg-surface">
        <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="t-eyebrow">How Sufra works</p>
            <h2 id="how" className="mt-2 t-hero text-evergreen">
              One need, many hands, confirmed at the door.
            </h2>
          </div>
          <HowSteps />
          <div className="mt-10">
            <a href={href('/how-it-works')} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-green hover:underline">
              Read the full process, including food safety <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
            </a>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Photo band */}
      <PhotoBand />

      {/* ---------------------------------------------------------------- Live needs */}
      <section aria-labelledby="needs" className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 lg:py-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="t-eyebrow">Open now</p>
            <h2 id="needs" className="mt-2 t-hero text-evergreen">
              <CountUp to={needed} /> meals still needed
            </h2>
            <p className="mt-2 t-small text-ink-3">Across {open.length} verified requests · sample data</p>
          </div>
          <LinkButton href={href('/explore')} variant="secondary">
            See all requests <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
          </LinkButton>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {open.slice(0, 3).map(({ r }) => (
            <div key={r.id} className="reveal"><MealCard req={r} to={`/r/${r.id}`} /></div>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------- Impact */}
      <section aria-labelledby="impact-h" className="on-dark bg-evergreen text-on-dark">
        <div className="reveal mx-auto grid max-w-[1240px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.25fr] lg:py-24">
          <div>
            <p className="t-eyebrow !text-amber">Impact you can check</p>
            <h2 id="impact-h" className="mt-2 t-hero">Pledged isn’t delivered. We count both, separately.</h2>
            <p className="mt-5 max-w-md t-lead text-on-dark-2">A meal only counts as delivered when the receiving organization enters the donor’s handover code. Partial deliveries count only what arrived.</p>
            <a href={href('/impact')} className="mt-6 inline-flex min-h-11 items-center gap-1.5 font-semibold text-amber hover:underline">
              How we count <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
            </a>
          </div>
          <div>
            <dl className="grid gap-3 sm:grid-cols-3">
              {[
                ['Pledged', impact.mealsPledged, 'Offered by donors, not yet declined or cancelled'],
                ['Accepted', impact.mealsAccepted, 'Agreed by an organization, handover arranged'],
                ['Delivered', impact.mealsDelivered, 'Confirmed received with a handover code'],
              ].map(([l, v, d], i) => (
                <div key={l as string} className={`rounded-3xl p-5 ${i === 2 ? 'bg-amber text-ink' : 'bg-white/7 ring-1 ring-white/10'}`}>
                  <dt className="t-label">{l as string}</dt>
                  <dd className="mt-2 t-metric text-5xl">{fmtNum(v as number)}</dd>
                  <dd className={`mt-2 t-small ${i === 2 ? 'text-ink/80' : 'text-on-dark-2'}`}>{d as string}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 t-small text-on-dark-2">
              Sample activity for this demo. <b className="text-on-dark">Real-world verified meals so far: 0</b> — Sufra hasn’t run with real organizations yet.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Organizations */}
      <section aria-labelledby="orgs" className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 lg:py-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="t-eyebrow">Organizations</p>
            <h2 id="orgs" className="mt-2 t-hero text-evergreen">
              The kitchens and masjids setting the table
            </h2>
            <p className="mt-3 t-small text-ink-3">Fictional sample organizations for this demo. Sufra has no real partnerships yet.</p>
          </div>
          <LinkButton href={href('/for-organizations')} variant="secondary">
            Register your organization
          </LinkButton>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {orgs.map((o) => (
            <OrgCard key={o.id} org={o} to={`/organizations#${o.id}`} />
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------- Final CTA */}
      <section className="reveal px-5 pb-16 sm:px-8 lg:pb-24">
        <div className="mx-auto grid max-w-[1240px] items-center gap-8 overflow-hidden rounded-[40px] bg-clay-soft p-6 sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:p-14">
          <div>
            <h2 className="t-hero text-evergreen">Your contribution can help complete a table.</h2>
            <p className="mt-4 max-w-lg t-lead text-ink-2">Pick a verified need near you and give what you can manage. Even 10 meals fills part of an iftar.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <LinkButton href={href('/explore')} variant="give" size="lg">
                <HandHeart className="size-5" aria-hidden /> Contribute meals
              </LinkButton>
              <LinkButton href={href('/for-organizations')} variant="secondary" size="lg">
                Post a need for your organization
              </LinkButton>
            </div>
          </div>
          <div className="aspect-[4/3] overflow-hidden rounded-[28px]">
            <Art kind="table" />
          </div>
        </div>
      </section>
    </>
  )
}

export function HowSteps() {
  const steps: [ArtKind, string, string][] = [
    ['kitchen', 'Organizations share what they need', 'A verified masjid or kitchen posts a need: “150 iftar boxes, tomorrow, 4:30–5:45 PM, G-9.”'],
    [ART_FOR_MEAL['Packed iftar box'], 'Donors pledge part of it', 'Give 10 meals or 100. Sufra holds your share so nobody over-gives, and you confirm basic food-handling.'],
    ['volunteer', 'The handover is arranged', 'The organization accepts and shares private drop-off details — or a volunteer collects from you.'],
    ['handover', 'Receipt is confirmed with a code', 'At the door they enter your 4-digit code. Only then does it count as delivered impact.'],
  ]
  return (
    <ol className="relative mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-6">
      <span className="runner absolute inset-x-[12%] top-[86px] hidden h-1.5 rounded-full opacity-60 lg:block" aria-hidden />
      {steps.map(([art, title, body], i) => (
        <li key={title} className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[26px] ring-1 ring-line">
            <Art kind={art} decorative />
            <span className="absolute start-3 top-3 grid size-10 place-items-center rounded-full bg-evergreen t-metric text-lg text-on-dark ring-4 ring-surface">{i + 1}</span>
          </div>
          <h3 className="mt-4 t-h3 text-evergreen">{title}</h3>
          <p className="mt-1.5 t-small text-ink-2">{body}</p>
        </li>
      ))}
    </ol>
  )
}

/* ------------------------------------------------------------------ Motion helpers */

/** Counts up to `to` once when scrolled into view. Shows the final number immediately under reduced motion. */
export function CountUp({ to, duration = 1100 }: { to: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [n, setN] = useState(to)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setN(to)
      return
    }
    setN(0)
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const start = performance.now()
      const tick = (now: number) => {
        const k = Math.min(1, (now - start) / duration)
        setN(Math.round(to * (1 - Math.pow(1 - k, 3))))
        if (k < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    })
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [to, duration])
  return (
    <span ref={ref} className="tabular-nums">
      {fmtNum(n)}
    </span>
  )
}

const TICKER = [
  'Ayesha pledged 50 fruit packs to Madina Welfare Kitchen',
  'Al-Noor accepted 75 iftar boxes from Daastan Kitchen',
  'Handover confirmed · 40 hot meals reached the table at I-8',
  'Sana picked up 30 boxes for Rahma Food Trust',
  'New need: 300 dates & water packs at Faizabad',
  'Hamid & Sons offered 20 boxes · awaiting review',
]

function LiveTicker() {
  const items = [...TICKER, ...TICKER]
  return (
    <section aria-label="Recent activity (sample data)" className="ticker overflow-hidden border-y border-line bg-surface/70 py-3">
      <div className="flex items-center gap-3 px-5 sm:px-8">
        <span className="flex shrink-0 items-center gap-2 rounded-full bg-evergreen px-3 py-1 text-xs font-semibold text-on-dark">
          <span className="live-dot size-1.5 rounded-full bg-amber" aria-hidden /> Live · sample
        </span>
        <div className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_6%,black_94%,transparent)]">
          <ul className="ticker-track flex w-max gap-10 t-small text-ink-2">
            {items.map((x, i) => (
              <li key={i} className="whitespace-nowrap" aria-hidden={i >= TICKER.length || undefined}>
                <span className="me-2 text-amber-ink">●</span>
                {x}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

const BAND: [ArtKind, string, string][] = [
  ['kitchen', 'Cooked with care', 'Kitchens list allergens and cooking times before anything leaves.'],
  ['volunteer', 'Collected by neighbours', 'Volunteers pick up when a donor can’t deliver.'],
  ['handover', 'Confirmed at the door', 'A 4-digit code turns a pledge into a meal that counts.'],
]

function PhotoBand() {
  return (
    <section aria-label="From kitchen to table" className="mx-auto max-w-[1240px] px-5 pt-16 sm:px-8 lg:pt-24">
      <div className="grid gap-5 md:grid-cols-[1.3fr_1fr_1fr]">
        {BAND.map(([kind, title, body], i) => (
          <figure key={kind} className={cx('reveal group relative overflow-hidden rounded-[28px] ring-1 ring-black/5', i === 0 ? 'aspect-[4/3] md:aspect-auto md:min-h-[420px]' : 'aspect-[4/3] md:aspect-[3/4]')}>
            <Art kind={kind} decorative />
            <div className="absolute inset-0 bg-gradient-to-t from-evergreen/85 via-evergreen/20 to-transparent" aria-hidden />
            <figcaption className="absolute inset-x-0 bottom-0 p-5 text-on-dark sm:p-6">
              <p className="t-h3">{title}</p>
              <p className="mt-1 t-small text-on-dark-2">{body}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
