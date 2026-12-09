import { CalendarDays, Clock, MapPin, Truck, Lock, Utensils, Inbox, ArrowLeft, HandHeart, XCircle } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../lib/store.tsx'
import { canSeeCoordination, closeRequest, contributionsFor, isOpenForPledges, progressOf } from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { fmtDate, fmtNum, fmtTime } from '../lib/format.ts'
import { href } from '../lib/router.tsx'
import { Badge, Button, Callout, Card, EmptyState, LinkButton, MealMeter, RequestBadge, VerifiedBadge } from '../components/ui.tsx'
import { ContributionRow } from '../components/ContributionRow.tsx'
import NotFound from './NotFound.tsx'

export default function RequestDetail({ id }: { id: string }) {
  const { state, session, update, toast } = useStore()
  const [confirmClose, setConfirmClose] = useState(false)
  const req = state.requests.find((r) => r.id === id)
  if (!req) return <NotFound what="request" />
  const org = state.organizations.find((o) => o.id === req.orgId)!
  const p = progressOf(state, req)
  const today = todayIso()
  const isOwner = session?.role === 'organization' && session.actorId === req.orgId
  const isDonor = session?.role === 'donor'
  const open = isOpenForPledges(state, req, today)
  const all = contributionsFor(state, req.id)
  const mine = isDonor ? all.filter((c) => c.donorId === session!.actorId) : []
  const showCoord = canSeeCoordination(state, req, session?.role ?? null, session?.actorId ?? null)
  const unit = req.mealType === 'Dates & water' ? 'packs' : 'meals'

  const order = ['pending', 'clarification', 'accepted', 'completed', 'declined', 'cancelled']
  const sorted = [...all].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status))

  const cta = open ? (
    <LinkButton href={href(`/r/${req.id}/give`)} variant="amber" className="min-h-12 w-full text-base">
      <HandHeart className="size-5" aria-hidden /> Contribute meals
    </LinkButton>
  ) : (
    <p className="rounded-xl bg-cream-200 p-3 text-center text-sm font-medium">
      {req.date < today ? 'This date has passed.' : p.status === 'closed' ? 'This request is closed.' : 'This need is fully pledged. Thank you!'}
    </p>
  )

  return (
    <div>
      <a href={href(isOwner ? '/org' : '/explore')} className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-green hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> {isOwner ? 'Organization dashboard' : 'All requests'}
      </a>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-6">
          <div>
            <div className="mb-3 flex flex-wrap gap-2">
              <RequestBadge status={p.status} />
              {req.isDemo && <Badge>Sample request</Badge>}
            </div>
            <h1 className="text-3xl font-semibold sm:text-4xl">{req.title}</h1>
            <p className="mt-2 text-muted">
              Posted by <span className="font-semibold text-ink">{org.name}</span>
            </p>
          </div>

          <Card className="p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-muted">Still needed</p>
                <p className="font-display text-5xl font-semibold text-evergreen tabular-nums">{fmtNum(p.remaining)}</p>
              </div>
              <p className="text-right text-sm text-muted">
                of <span className="font-semibold text-ink">{fmtNum(p.needed)}</span> {unit}
                <br />
                {p.committedPct}% committed
              </p>
            </div>
            <div className="mt-4">
              <MealMeter p={p} />
            </div>
          </Card>

          <Card as="section" className="p-5">
            <h2 className="text-xl font-semibold">What’s needed</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <Info icon={<Utensils />} k="Meal type" v={req.mealType} />
              <Info icon={<CalendarDays />} k="Date" v={fmtDate(req.date, today)} />
              <Info icon={<Clock />} k="Handover window" v={`${fmtTime(req.windowStart)} – ${fmtTime(req.windowEnd)}`} />
              <Info icon={<Truck />} k="Handover" v={req.handover} />
              <Info icon={<MapPin />} k="General area" v={req.area} />
            </dl>
            {req.requirements.length > 0 && (
              <div className="mt-5">
                <h3 className="font-sans text-sm font-semibold text-ink">Food requirements</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {req.requirements.map((r) => (
                    <Badge key={r} tone="green">
                      {r}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {req.notes && <p className="mt-5 border-t border-line pt-4 text-ink/85">{req.notes}</p>}
          </Card>

          <Card as="section" className="p-5">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Lock className="size-5 text-green" aria-hidden /> Coordination details
            </h2>
            {showCoord ? (
              <p className="mt-3 rounded-xl bg-green-tint p-4 text-ink">{req.coordination}</p>
            ) : (
              <p className="mt-2 text-sm text-muted">
                Exact handover instructions are shared only with donors whose contribution has been accepted. This keeps the
                organization’s and beneficiaries’ locations private.
              </p>
            )}
          </Card>

          {isOwner && (
            <section aria-labelledby="incoming">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 id="incoming" className="text-2xl font-semibold">
                  Contributions <span className="text-muted">({all.length})</span>
                </h2>
                {!req.closed && p.status !== 'delivered' && !confirmClose && (
                  <Button variant="danger" onClick={() => setConfirmClose(true)}>
                    <XCircle className="size-4" aria-hidden /> Close request
                  </Button>
                )}
              </div>
              {confirmClose && (
                <div className="animate-rise mb-4 rounded-xl border border-danger/30 bg-danger-tint p-4">
                  <p className="font-semibold text-danger">Close this request to new pledges?</p>
                  <p className="mt-1 text-sm text-ink/85">Existing contributions stay as they are. You can still accept them and confirm deliveries.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="danger"
                      autoFocus
                      onClick={() => {
                        update((s) => closeRequest(s, req.id, org.id))
                        setConfirmClose(false)
                        toast('Request closed to new pledges.', 'info')
                      }}
                    >
                      Yes, close request
                    </Button>
                    <Button variant="ghost" onClick={() => setConfirmClose(false)}>Keep it open</Button>
                  </div>
                </div>
              )}
              {sorted.length ? (
                <ul className="grid gap-2.5">
                  {sorted.map((c) => (
                    <ContributionRow key={c.id} c={c} />
                  ))}
                </ul>
              ) : (
                <EmptyState icon={<Inbox className="size-6" />} title="No contributions yet">
                  When donors pledge meals, they’ll appear here for you to accept or decline.
                </EmptyState>
              )}
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {!isOwner && <Card className="p-5">{cta}{open && <p className="mt-2 text-center text-xs text-muted">Give any amount up to {fmtNum(p.remaining)} {unit}.</p>}</Card>}
          {mine.length > 0 && (
            <Card className="p-5">
              <h2 className="text-lg font-semibold">Your contributions here</h2>
              <ul className="mt-3 grid gap-2">
                {mine.map((c) => (
                  <ContributionRow key={c.id} c={c} show="request" />
                ))}
              </ul>
            </Card>
          )}
          <Card className="p-5">
            <h2 className="text-lg font-semibold">{org.name}</h2>
            <p className="text-sm text-muted">
              {org.kind} · {org.area} · serving since {org.servesSince}
            </p>
            <div className="mt-3">
              <VerifiedBadge org={org} withNote />
            </div>
            <p className="mt-3 text-sm text-ink/85">{org.about}</p>
          </Card>
          {org.verification === 'pending' && !isOwner && (
            <Callout tone="amber" title="Not yet verified">
              This organization’s documents haven’t been reviewed. You can still contribute, but check with them directly first.
            </Callout>
          )}
        </aside>
      </div>
      {/* Mobile sticky CTA */}
      {!isOwner && open && (
        <div className="fixed inset-x-0 bottom-16 z-20 border-t border-line bg-paper/95 p-3 backdrop-blur lg:hidden">{cta}</div>
      )}
    </div>
  )
}

function Info({ icon, k, v }: { icon: React.ReactNode; k: string; v: string }) {
  return (
    <div className="flex gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-green-tint text-green [&>svg]:size-4.5" aria-hidden>
        {icon}
      </span>
      <div>
        <dt className="text-sm text-muted">{k}</dt>
        <dd className="font-semibold">{v}</dd>
      </div>
    </div>
  )
}
