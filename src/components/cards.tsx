import { ArrowUpRight, CalendarDays, ChevronRight, Clock, MapPin, Bike, Package, AlertCircle, RefreshCw } from 'lucide-react'
import type { Contribution, MealRequest, Organization, VolunteerTask } from '../lib/types.ts'
import { progressOf, contributionsFor } from '../lib/domain.ts'
import { useStore } from '../lib/store.tsx'
import { fmtAgo, fmtDate, fmtNum, fmtTime, fmtWindow, unitFor } from '../lib/format.ts'
import { todayIso } from '../lib/seed.ts'
import { href } from '../lib/router.tsx'
import { nextStep } from '../lib/nextStep.ts'
import { useT } from '../lib/i18n.ts'
import { Art, ART_FOR_MEAL } from '../art/MealArt.tsx'
import { Avatar, Badge, ContributionPill, MealMeter, RequestPill, VerifiedMark, cx } from './ui.tsx'

/** Discovery card: image-led, one number, slim progress. The full legend lives on the request page. */
export function MealCard({ req, to, size = 'md' }: { req: MealRequest; to: string; size?: 'md' | 'sm' }) {
  const { state } = useStore()
  const t = useT()
  const today = todayIso()
  const org = state.organizations.find((o) => o.id === req.orgId)!
  const p = progressOf(state, req, today)
  const unit = unitFor(req.mealType, p.remaining)
  return (
    <article className={cx('group relative flex flex-col overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-1)] ring-1 ring-line transition-shadow hover:shadow-[var(--shadow-2)]', size === 'sm' && 'w-[78vw] max-w-[300px] shrink-0 snap-start')}>
      <div className="relative aspect-[4/3] overflow-hidden">
        <div className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]">
          <Art kind={ART_FOR_MEAL[req.mealType]} decorative />
        </div>
        <div className="absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-2">
          <RequestPill p={p} />
          {req.isDemo && <Badge tone="outline" className="bg-surface/90 backdrop-blur">{t('Sample data')}</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="flex items-center gap-1.5 t-meta">
          <span className="truncate font-medium text-ink-2">{org.name}</span>
          {org.verification === 'verified' && <VerifiedTick />}
        </p>
        <h3 className="mt-1 t-h3 text-evergreen">
          <a href={href(to)} className="after:absolute after:inset-0 after:rounded-[22px] focus-visible:outline-none">
            {req.title}
          </a>
        </h3>
        <div className="mt-auto pt-4">
          <p className="mb-2 flex items-baseline gap-1.5">
            {p.remaining > 0 ? (
              <>
                <span className="t-metric text-[1.9rem] text-evergreen">{fmtNum(p.remaining)}</span>
                <span className="t-small text-ink-2">
                  {t('of')} {fmtNum(p.needed)} {unit} {t('still needed')}
                </span>
              </>
            ) : (
              <span className="t-title text-green">{p.status === 'delivered' ? 'All meals received' : 'Fully pledged — thank you'}</span>
            )}
          </p>
          <MealMeter p={p} size="sm" legend={false} unit={unit} />
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 t-meta">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" aria-hidden /> {fmtDate(req.date, today, { short: true })}, {fmtWindow(req.windowStart, req.windowEnd)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden /> {req.area}
            </span>
          </p>
        </div>
      </div>
    </article>
  )
}

export function VerifiedTick() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-green" role="img" aria-label="Verified">
      <path fill="currentColor" d="M8 0l1.9 1.4 2.3-.2.8 2.2 2 1.2-.6 2.3.6 2.3-2 1.2-.8 2.2-2.3-.2L8 16l-1.9-1.4-2.3.2-.8-2.2-2-1.2.6-2.3L1 6.8l2-1.2.8-2.2 2.3.2z" />
      <path d="M5 8.2 7 10l4-4.2" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Organization card: identity and track record, not request data. */
export function OrgCard({ org, to }: { org: Organization; to?: string }) {
  const { state } = useStore()
  const today = todayIso()
  const reqs = state.requests.filter((r) => r.orgId === org.id)
  const open = reqs.filter((r) => progressOf(state, r, today).status === 'open').length
  const delivered = reqs.reduce((n, r) => n + progressOf(state, r, today).delivered, 0)
  return (
    <article className="relative flex h-full flex-col rounded-[22px] border border-line bg-surface p-5">
      <div className="flex items-start gap-3.5">
        <Avatar name={org.name} tone={org.tone} size={52} square />
        <div className="min-w-0">
          <h3 className="t-h3 text-evergreen">
            {to ? (
              <a href={href(to)} className="after:absolute after:inset-0 after:rounded-[22px]">
                {org.name}
              </a>
            ) : (
              org.name
            )}
          </h3>
          <p className="t-meta">
            {org.kind} · {org.area} · since {org.servesSince}
          </p>
        </div>
      </div>
      <p className="mt-3.5 t-small text-ink-2">{org.about}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
        <VerifiedMark org={org} />
        <span className="t-meta">
          {open} open · {fmtNum(delivered)} received
        </span>
      </div>
    </article>
  )
}

/** Donor-side contribution card: status first, then "what happens next". */
export function ContributionCard({ c }: { c: Contribution }) {
  const { state } = useStore()
  const today = todayIso()
  const req = state.requests.find((r) => r.id === c.requestId)!
  const org = state.organizations.find((o) => o.id === req.orgId)!
  const step = nextStep(state, c, req, 'donor', today)
  const partial = c.status === 'completed' && (c.receivedQuantity ?? c.quantity) < c.quantity
  return (
    <article className={cx('relative overflow-hidden rounded-[22px] border bg-surface', step.who === 'you' ? 'border-amber shadow-[0_0_0_3px_rgb(232_169_74/0.18)]' : 'border-line')}>
      <div className="flex gap-3.5 p-4">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl">
          <Art kind={ART_FOR_MEAL[req.mealType]} decorative />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <ContributionPill status={c.status} partial={partial} />
            {c.requestChangedSincePledge && ['pending', 'clarification', 'accepted'].includes(c.status) && (
              <Badge tone="warning" icon={<RefreshCw aria-hidden />}>
                Request updated
              </Badge>
            )}
          </div>
          <h3 className="mt-1.5 t-title">
            <a href={href(`/app/c/${c.id}`)} className="after:absolute after:inset-0">
              {fmtNum(c.quantity)} {unitFor(req.mealType, c.quantity)} · {org.name}
            </a>
          </h3>
          <p className="truncate t-meta">{req.title}</p>
        </div>
      </div>
      <div className={cx('flex items-start gap-2 border-t px-4 py-3 t-small', step.who === 'you' ? 'border-amber/40 bg-amber-soft text-ink' : 'border-line bg-canvas/60 text-ink-2')}>
        {step.who === 'you' ? <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-ink" aria-hidden /> : <Clock className="mt-0.5 size-4 shrink-0" aria-hidden />}
        <span>
          {step.who === 'you' && <span className="sr-only">Action needed: </span>}
          <b className="font-semibold">{step.title}</b>
        </span>
      </div>
    </article>
  )
}

/** Organization-side incoming pledge: who, how many, what — with the next action as a button-like link. */
export function IncomingCard({ c, showRequest = true }: { c: Contribution; showRequest?: boolean }) {
  const { state } = useStore()
  const today = todayIso()
  const req = state.requests.find((r) => r.id === c.requestId)!
  const donor = state.donors.find((d) => d.id === c.donorId)!
  const step = nextStep(state, c, req, 'organization', today)
  const task = state.tasks.find((t) => t.contributionId === c.id && t.status !== 'cancelled')
  const partial = c.status === 'completed' && (c.receivedQuantity ?? c.quantity) < c.quantity
  return (
    <article className="relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-green/40">
      <div className="row-span-2 grid size-14 place-content-center rounded-2xl bg-sunken text-center">
        <span className="t-metric text-xl text-evergreen">{fmtNum(c.quantity)}</span>
        <span className="text-[10px] font-semibold tracking-wide text-ink-3">{unitFor(req.mealType, c.quantity).toUpperCase()}</span>
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="t-title">
            <a href={href(`/app/c/${c.id}`)} className="after:absolute after:inset-0 after:rounded-2xl">
              {donor.name}
            </a>
          </h3>
          <ContributionPill status={c.status} partial={partial} />
          {!c.meetsRequirements && ['pending', 'clarification'].includes(c.status) && <Badge tone="warning">Differs from requirements</Badge>}
        </div>
        <p className="truncate t-small text-ink-2">{c.foodDescription}</p>
      </div>
      <ChevronRight className="row-span-2 size-5 text-ink-3 rtl:rotate-180" aria-hidden />
      <p className="col-start-2 flex flex-wrap items-center gap-x-3 gap-y-0.5 t-meta">
        <span className="inline-flex items-center gap-1">
          <Clock className="size-3.5" aria-hidden /> {fmtDate(req.date, today, { short: true })} {fmtTime(c.arrivalTime)}
        </span>
        <span className="inline-flex items-center gap-1">
          {c.handover === 'Organization collects' ? <Bike className="size-3.5" aria-hidden /> : <Package className="size-3.5" aria-hidden />}
          {c.handover === 'Organization collects' ? (task ? `Volunteer: ${task.status.replace('_', ' ')}` : 'You collect') : 'Drop-off'}
        </span>
        {showRequest && <span className="truncate">· {req.title}</span>}
        {step.who === 'you' && <span className="font-semibold text-amber-ink">· {step.title}</span>}
      </p>
    </article>
  )
}

export function TaskCard({ t, to }: { t: VolunteerTask; to: string }) {
  const { state } = useStore()
  const today = todayIso()
  const c = state.contributions.find((x) => x.id === t.contributionId)!
  const org = state.organizations.find((o) => o.id === t.orgId)!
  const req = state.requests.find((r) => r.id === t.requestId)!
  const label = { open: 'Needs a volunteer', assigned: 'Assigned to you', picked_up: 'Picked up', dropped_off: 'Dropped off', cancelled: 'Cancelled' }[t.status]
  const tone = { open: 'amber', assigned: 'green', picked_up: 'info', dropped_off: 'solid', cancelled: 'neutral' }[t.status] as 'amber'
  return (
    <article className="relative rounded-[22px] border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <Badge tone={tone}>{label}</Badge>
        <span className="t-meta">{fmtDate(t.date, today, { short: true })} · {fmtTime(t.pickupTime)}</span>
      </div>
      <h3 className="mt-2 t-title">
        <a href={href(to)} className="after:absolute after:inset-0 after:rounded-[22px]">
          Collect {fmtNum(c.quantity)} {unitFor(req.mealType, c.quantity)} for {org.name}
        </a>
      </h3>
      <ol className="mt-3 grid gap-1.5 t-small text-ink-2">
        <li className="flex items-center gap-2">
          <span className="grid size-6 place-items-center rounded-full bg-amber-soft text-xs font-bold text-amber-ink">A</span> Pickup near {t.pickupArea}
        </li>
        <li className="flex items-center gap-2">
          <span className="grid size-6 place-items-center rounded-full bg-green-soft text-xs font-bold text-green">B</span> Drop at {t.dropArea}
        </li>
      </ol>
    </article>
  )
}

/** Compact request row for organization workspaces (number-led, from Direction B). */
export function RequestRow({ req, to }: { req: MealRequest; to: string }) {
  const { state } = useStore()
  const today = todayIso()
  const p = progressOf(state, req, today)
  const list = contributionsFor(state, req.id)
  const review = list.filter((c) => c.status === 'pending' || c.status === 'clarification').length
  return (
    <article className="relative rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-green/40">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <RequestPill p={p} />
            {review > 0 && <Badge tone="amber">{review} to review</Badge>}
            {p.overdueHandovers > 0 && <Badge tone="danger">{p.overdueHandovers} unconfirmed</Badge>}
          </div>
          <h3 className="t-title">
            <a href={href(to)} className="after:absolute after:inset-0 after:rounded-2xl">
              {req.title}
            </a>
          </h3>
          <p className="t-meta">
            {fmtDate(req.date, today)} · {fmtWindow(req.windowStart, req.windowEnd)} · {p.contributionCount} contribution{p.contributionCount === 1 ? '' : 's'}
          </p>
        </div>
        <div className="shrink-0 text-end">
          <p className="t-metric text-2xl text-evergreen">
            {fmtNum(p.delivered + p.accepted)}
            <span className="text-base text-ink-3">/{fmtNum(p.needed)}</span>
          </p>
          <p className="t-caption">{p.remaining > 0 ? `${fmtNum(p.remaining)} still needed` : 'covered'}</p>
        </div>
      </div>
      <div className="mt-3">
        <MealMeter p={p} size="sm" legend={false} />
      </div>
    </article>
  )
}

export function ActivityLine({ at, children }: { at: string; children: React.ReactNode }) {
  return (
    <li className="flex items-start justify-between gap-3 t-small">
      <span className="text-ink-2">{children}</span>
      <span className="shrink-0 t-caption">{fmtAgo(at)}</span>
    </li>
  )
}

export function ExternalLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <a href={to} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-green underline decoration-green/40 underline-offset-2 hover:decoration-green">
      {children}
      <ArrowUpRight className="size-3.5" aria-hidden />
    </a>
  )
}
