import { ArrowRight, HandHeart } from '../components/icons.tsx'
import { useStore } from '../lib/store.tsx'
import { impactOf, progressOf } from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { href } from '../lib/router.tsx'
import { fmtDate, fmtNum, fmtWindow } from '../lib/format.ts'
import { useT } from '../lib/i18n.ts'
import { Art, ART_FOR_MEAL, type ArtKind } from '../art/MealArt.tsx'
import { MealCard, OrgCard } from '../components/cards.tsx'
import { Badge, LinkButton, PlateTable } from '../components/ui.tsx'

const CHATTER: [string, number][] = [
  ['150 iftar meals needed tomorrow at G-9 Markaz, Islamabad.', 0],
  ['Handover 4:30–5:45 PM, before maghrib.', 6],
  ['80 pledged · 70 still needed', 2],
  ['Can anyone do 20 more boxes?? fwd', 9],
  ['150 iftar meals needed tomorrow at G-9 Markaz, Islamabad.', 4],
  ['who is bringing water', 1],
  ['is this still needed?', 12],
]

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
      {/* ---------------------------------------------------------------- Hero: chatter resolves into one statement */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-[1240px] px-5 pt-10 pb-16 sm:px-8 lg:pt-14 lg:pb-24">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
            <figure aria-labelledby="chatter-cap" className="animate-fade">
              <figcaption id="chatter-cap" className="t-caption not-italic">Sample messages — how iftar offers arrive today</figcaption>
              <ul className="mt-3 space-y-1.5">
                {CHATTER.map(([line, indent], i) => (
                  <li key={i} className="t-chatter" style={{ paddingInlineStart: `${indent}ch` }}>
                    {line}
                  </li>
                ))}
              </ul>
            </figure>
            {feature && (
              <a href={href(`/r/${feature.r.id}`)} className="group block rounded-[14px] border border-line bg-surface p-5 transition-colors hover:border-ink sm:p-6">
                <p className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="green">Live need · sample</Badge>
                  <span className="t-caption">
                    {fmtDate(feature.r.date, today, { short: true })}, {fmtWindow(feature.r.windowStart, feature.r.windowEnd)}
                  </span>
                </p>
                <p className="mt-3 t-h3 group-hover:underline">{feature.r.title}</p>
                <p className="t-meta">{state.organizations.find((o) => o.id === feature.r.orgId)!.name}</p>
                <div className="mt-4">
                  <PlateTable p={feature.p} compact />
                </div>
                <p className="mt-3 flex items-baseline gap-2">
                  <span className="t-metric text-4xl text-green">{fmtNum(feature.p.remaining)}</span>
                  <span className="t-small text-ink-2">of {fmtNum(feature.p.needed)} still needed</span>
                </p>
              </a>
            )}
          </div>

          <div className="mt-14 grid gap-8 lg:mt-20 lg:grid-cols-[7fr_3fr] lg:items-end">
            <h1 className="t-display animate-rise">{lang === 'ur' ? t('Goodness is better when shared.') : 'Goodness is better when shared.'}</h1>
            <div className="lg:pb-2">
              <p className="t-need text-[1.35rem]">{fmtNum(needed)} meals still needed</p>
              <p className="mt-2 t-small text-ink-2">
                {lang === 'ur' ? t('heroLead') : 'Verified masjids and kitchens post what they need. Give ten meals or a hundred. A meal counts only when it reaches the table.'}
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <LinkButton href={href('/explore')} variant="give" size="lg">
                  {t('Contribute meals')} <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
                </LinkButton>
                <LinkButton href={href('/for-organizations')} variant="secondary" size="lg">
                  {t('For organizations')}
                </LinkButton>
              </div>
            </div>
          </div>
          <ul className="mt-12 grid gap-x-8 gap-y-2 border-t border-line pt-5 t-small text-ink-2 sm:grid-cols-3">
            {['Verified organizations only', 'Give part of a need', 'Counted only when received'].map((label) => (
              <li key={label}>{label}</li>
            ))}
          </ul>
        </div>
      </section>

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

      {/* ---------------------------------------------------------------- Live needs */}
      <section aria-labelledby="needs" className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 lg:py-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="t-eyebrow">Open now</p>
            <h2 id="needs" className="mt-2 t-hero text-evergreen">
              {fmtNum(needed)} meals still needed
            </h2>
            <p className="mt-2 t-small text-ink-3">Across {open.length} verified requests · sample data</p>
          </div>
          <LinkButton href={href('/explore')} variant="secondary">
            See all requests <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
          </LinkButton>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {open.slice(0, 3).map(({ r }) => (
            <MealCard key={r.id} req={r} to={`/r/${r.id}`} />
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------- Impact */}
      <section aria-labelledby="impact-h" className="on-dark bg-evergreen text-on-dark">
        <div className="mx-auto grid max-w-[1240px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_1.25fr] lg:py-24">
          <div>
            <p className="t-eyebrow !text-on-dark-2">Impact you can check</p>
            <h2 id="impact-h" className="mt-2 t-hero">Pledged isn’t delivered. We count both, separately.</h2>
            <p className="mt-5 max-w-md t-lead text-on-dark-2">A meal only counts as delivered when the receiving organization enters the donor’s handover code. Partial deliveries count only what arrived.</p>
            <a href={href('/impact')} className="mt-6 inline-flex min-h-11 items-center gap-1.5 font-semibold text-[#7fd1a6] hover:underline">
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
                <div key={l as string} className={`rounded-[14px] p-5 ${i === 2 ? 'bg-[#e3efe8] text-ink' : 'bg-white/7 ring-1 ring-white/10'}`}>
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
      <section className="px-5 pb-16 sm:px-8 lg:pb-24">
        <div className="mx-auto grid max-w-[1240px] items-center gap-8 overflow-hidden rounded-[18px] bg-surface border border-line p-6 sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:p-14">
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
          <div className="aspect-[4/3] overflow-hidden rounded-[14px]">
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
      {steps.map(([art, title, body], i) => (
        <li key={title} className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] ring-1 ring-line">
            <Art kind={art} decorative />
          </div>
          <p className="mt-4 t-metric text-2xl text-ink-3">0{i + 1}</p>
          <h3 className="mt-1 t-h3 text-evergreen">{title}</h3>
          <p className="mt-1.5 t-small text-ink-2">{body}</p>
        </li>
      ))}
    </ol>
  )
}
