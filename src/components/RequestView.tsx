import { CalendarDays, Clock, HandHeart, Lock, MapPin, Truck, Utensils, Package, ShieldCheck, Settings2 } from 'lucide-react'
import { useStore } from '../lib/store.tsx'
import { canSeeCoordination, contributionsFor, isPublic, progressOf } from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { fmtAgo, fmtDate, fmtNum, fmtWindow, unitFor } from '../lib/format.ts'
import { href } from '../lib/router.tsx'
import { Art, ART_FOR_MEAL } from '../art/MealArt.tsx'
import { ContributionCard, OrgCard } from './cards.tsx'
import { Badge, Callout, EmptyState, LinkButton, MealMeter, PlateTable, RequestPill, VerifiedMark, cx } from './ui.tsx'

export function RequestView({ id, base }: { id: string; base: '' | '/app' }) {
  const { state, session } = useStore()
  const today = todayIso()
  const req = state.requests.find((r) => r.id === id)
  const isOwner = session?.role === 'organization' && req && session.actorId === req.orgId
  if (!req || (!isPublic(state, req) && !isOwner && session?.role !== 'admin'))
    return (
      <EmptyState
        art="table"
        title="This request isn’t available"
        action={
          <LinkButton href={href(`${base}/explore`)} variant="primary">
            Explore open needs
          </LinkButton>
        }
      >
        It may have been removed, belong to an organization awaiting verification, or the demo data was reset in this browser.
      </EmptyState>
    )
  const org = state.organizations.find((o) => o.id === req.orgId)!
  const p = progressOf(state, req, today)
  const unit = unitFor(req.mealType)
  const mine = session?.role === 'donor' ? contributionsFor(state, req.id).filter((c) => c.donorId === session.actorId) : []
  const showCoord = canSeeCoordination(state, req, session?.role ?? null, session?.actorId ?? null)
  const open = p.status === 'open'
  const giveTo = `/app/r/${req.id}/give`

  const statusNote: Record<string, { tone: 'info' | 'success' | 'neutral' | 'danger' | 'warning'; title: string; body: string }> = {
    'fully-pledged': { tone: 'info', title: 'Fully pledged — waiting for the organization to review', body: 'If any pledge is declined or cancelled, those meals reopen here.' },
    fulfilled: { tone: 'success', title: 'This table is covered', body: 'Every meal needed has been accepted. Thank you to everyone who gave.' },
    delivered: { tone: 'success', title: 'All meals received', body: 'The organization confirmed every meal with handover codes.' },
    closed: { tone: 'neutral', title: 'Closed to new pledges', body: req.stateNote ?? 'The organization closed this request.' },
    cancelled: { tone: 'danger', title: 'Cancelled by the organization', body: req.stateNote ?? 'This request was cancelled. Any pledges were released.' },
    expired: { tone: 'neutral', title: 'This date has passed', body: 'Pledging has closed. See today’s open needs instead.' },
    held: { tone: 'warning', title: 'Not visible to donors yet', body: 'This organization is awaiting verification by the Sufra team. Donors will see this request once it’s verified.' },
  }
  const note = statusNote[p.status]

  const cta = open ? (
    <LinkButton href={href(giveTo)} variant="give" size="lg" className="w-full">
      <HandHeart className="size-5" aria-hidden /> Contribute meals
    </LinkButton>
  ) : (
    <LinkButton href={href(`${base}/explore`)} variant="secondary" size="lg" className="w-full">
      Find another need
    </LinkButton>
  )

  return (
    <div className="pb-28 lg:pb-0">
      <div className="relative aspect-[16/9] overflow-hidden rounded-[28px] sm:aspect-[21/8]">
        <Art kind={ART_FOR_MEAL[req.mealType]} alt={`Illustration of the requested meal type: ${req.mealType}`} />
        <div className="absolute start-4 top-4 flex flex-wrap gap-2">
          <RequestPill p={p} />
          {req.isDemo && <Badge tone="outline" className="bg-surface/90">Sample request</Badge>}
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-7">
          <header>
            <a href={href(`/organizations#${org.id}`)} className="inline-flex items-center gap-2 t-label text-ink-2 hover:text-green">
              {org.name}
            </a>
            <h1 className="mt-1 t-h1 text-evergreen">{req.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <VerifiedMark org={org} />
              <span className="inline-flex items-center gap-1.5 t-small text-ink-2">
                <MapPin className="size-4 text-green" aria-hidden /> {req.area}
              </span>
              <span className="t-meta">Updated {fmtAgo(req.updatedAt)}</span>
            </div>
          </header>

          {note && <Callout tone={note.tone} title={note.title}>{note.body}</Callout>}
          {isOwner && (
            <Callout tone="neutral" title="You’re viewing your own request as donors see it" action={<LinkButton href={href(`/app/requests/${req.id}`)} variant="primary" size="sm"><Settings2 className="size-4" aria-hidden /> Manage request</LinkButton>} />
          )}

          {/* Numbers (mobile shows here; desktop in the sticky side panel) */}
          <section aria-label="Progress" className="lg:hidden">
            <Numbers p={p} unit={unit} />
          </section>

          <section aria-labelledby="need-h" className="rounded-[24px] border border-line bg-surface p-5 sm:p-6">
            <h2 id="need-h" className="t-h2 text-evergreen">
              What’s needed
            </h2>
            <ul className="mt-5 grid gap-5 sm:grid-cols-2">
              <Info icon={<Utensils />} k="Meal type" v={req.mealType} />
              <Info icon={<CalendarDays />} k="Date" v={fmtDate(req.date, today)} />
              <Info icon={<Clock />} k="Handover window" v={fmtWindow(req.windowStart, req.windowEnd)} />
              <Info icon={<Truck />} k="Handover" v={req.handover === 'Either' ? 'Drop off, or they collect' : req.handover} />
            </ul>
            <div className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
              <div>
                <h3 className="t-label">Dietary requirements</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {req.dietary.map((r) => (
                    <Badge key={r} tone="green" icon={<ShieldCheck aria-hidden />}>
                      {r}
                    </Badge>
                  ))}
                </div>
              </div>
              {req.packaging.length > 0 && (
                <div>
                  <h3 className="t-label">Packaging & handling</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {req.packaging.map((r) => (
                      <Badge key={r} tone="neutral" icon={<Package aria-hidden />}>
                        {r}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {req.notes && <p className="mt-5 border-t border-line pt-5 t-body text-ink-2">{req.notes}</p>}
          </section>

          <section aria-labelledby="coord-h" className={cx('rounded-[24px] p-5 sm:p-6', showCoord ? 'bg-green-soft' : 'border border-dashed border-line-strong')}>
            <h2 id="coord-h" className="flex items-center gap-2 t-h3 text-evergreen">
              <Lock className="size-5" aria-hidden /> Handover instructions
            </h2>
            {showCoord ? (
              <p className="mt-2 text-ink">{req.coordination}</p>
            ) : (
              <p className="mt-2 t-small text-ink-2">
                The exact drop-off point and contact person are shared only with donors whose contribution has been accepted, and with assigned volunteers. This keeps the organization’s location and the people it serves private.
              </p>
            )}
          </section>

          {mine.length > 0 && (
            <section aria-labelledby="mine-h">
              <h2 id="mine-h" className="mb-3 t-h3 text-evergreen">
                Your contributions here
              </h2>
              <div className="grid gap-3">
                {mine.map((c) => (
                  <ContributionCard key={c.id} c={c} />
                ))}
              </div>
            </section>
          )}

          <section aria-labelledby="org-h">
            <h2 id="org-h" className="mb-3 t-h3 text-evergreen">
              About the organization
            </h2>
            <OrgCard org={org} />
          </section>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <Numbers p={p} unit={unit} />
            {cta}
            {open && <p className="text-center t-caption">Give any amount up to {fmtNum(p.remaining)}. Other donors can cover the rest.</p>}
          </div>
        </aside>
      </div>

      {/* Mobile: sticky primary action, sits above the app tab bar when in the app */}
      <div className={cx('fixed inset-x-0 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur lg:hidden', base === '/app' ? 'bottom-[calc(68px+env(safe-area-inset-bottom))]' : 'bottom-0 pb-safe')}>
        <div className="mx-auto flex max-w-xl items-center gap-3">
          {open && (
            <p className="shrink-0 leading-tight">
              <span className="t-metric text-2xl text-evergreen">{fmtNum(p.remaining)}</span>
              <span className="block t-caption">still needed</span>
            </p>
          )}
          <div className="flex-1">{cta}</div>
        </div>
      </div>
    </div>
  )
}

function Numbers({ p, unit }: { p: ReturnType<typeof progressOf>; unit: string }) {
  return (
    <div className="rounded-[24px] border border-line bg-surface p-5">
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ['Needed', p.needed, 'text-ink'],
          ['Pledged', p.committed, 'text-green'],
          ['Remaining', p.remaining, 'text-clay'],
        ].map(([l, v, c]) => (
          <div key={l as string}>
            <p className={`t-metric text-3xl ${c}`}>{fmtNum(v as number)}</p>
            <p className="mt-1 t-caption">{l as string}</p>
          </div>
        ))}
      </div>
      <div className="mt-4">
        <PlateTable p={p} />
      </div>
      <div className="mt-4">
        <MealMeter p={p} unit={unit} />
      </div>
    </div>
  )
}

function Info({ icon, k, v }: { icon: React.ReactNode; k: string; v: string }) {
  return (
    <li className="flex gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-green-soft text-green [&>svg]:size-5" aria-hidden>
        {icon}
      </span>
      <div>
        <p className="t-meta">{k}</p>
        <p className="t-title">{v}</p>
      </div>
    </li>
  )
}
