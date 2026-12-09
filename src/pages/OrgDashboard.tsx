import { Plus, Inbox, ClipboardList, KeyRound } from 'lucide-react'
import { useStore } from '../lib/store.tsx'
import { impactOf, progressOf } from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { href } from '../lib/router.tsx'
import { DEMO_PEOPLE } from '../lib/seed.ts'
import { fmtDate, fmtNum } from '../lib/format.ts'
import { Card, EmptyState, LinkButton, MealMeter, PageHeader, RequestBadge, Stat, VerifiedBadge } from '../components/ui.tsx'
import { ContributionRow } from '../components/ContributionRow.tsx'
import { NeedsRole } from './NeedsRole.tsx'

export default function OrgDashboard() {
  const { state, session } = useStore()
  if (session?.role !== 'organization') return <NeedsRole role="organization" />
  const org = state.organizations.find((o) => o.id === session.actorId)!
  const today = todayIso()
  const reqs = state.requests.filter((r) => r.orgId === org.id)
  const reqIds = new Set(reqs.map((r) => r.id))
  const mine = state.contributions.filter((c) => reqIds.has(c.requestId))
  const toReview = mine.filter((c) => c.status === 'pending' || c.status === 'clarification')
  const toReceive = mine.filter((c) => c.status === 'accepted')
  const impact = impactOf(state, (c) => reqIds.has(c.requestId))
  const active = reqs.filter((r) => !r.closed && r.date >= today).sort((a, b) => a.date.localeCompare(b.date))
  const past = reqs.filter((r) => r.closed || r.date < today)

  return (
    <div>
      <PageHeader
        eyebrow={DEMO_PEOPLE[org.id]}
        title={org.name}
        actions={
          <LinkButton href={href('/org/new')} variant="amber" className="min-h-12 px-5">
            <Plus className="size-5" aria-hidden /> New meal request
          </LinkButton>
        }
      >
        <VerifiedBadge org={org} withNote />
      </PageHeader>

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Waiting for your review" value={toReview.length} hint={`${fmtNum(toReview.reduce((n, c) => n + c.quantity, 0))} meals`} tone={toReview.length ? 'pending' : 'default'} />
        <Stat label="Accepted, awaiting handover" value={impact.mealsAccepted - impact.mealsDelivered} hint="meals" />
        <Stat label="Meals received" value={impact.mealsDelivered} hint="confirmed with handover codes" tone="verified" />
        <Stat label="Active requests" value={active.length} />
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
        <section aria-labelledby="review-h" className="min-w-0">
          <h2 id="review-h" className="mb-3 flex items-center gap-2 text-2xl font-semibold">
            <Inbox className="size-6 text-green" aria-hidden /> Needs your review
          </h2>
          {toReview.length ? (
            <ul className="grid gap-2.5">
              {toReview.map((c) => (
                <ContributionRow key={c.id} c={c} />
              ))}
            </ul>
          ) : (
            <EmptyState icon={<Inbox className="size-6" />} title="All caught up">
              New pledges from donors will show up here.
            </EmptyState>
          )}

          <h2 id="receive-h" className="mt-8 mb-3 flex items-center gap-2 text-2xl font-semibold">
            <KeyRound className="size-6 text-green" aria-hidden /> Expected handovers
          </h2>
          {toReceive.length ? (
            <ul className="grid gap-2.5">
              {toReceive.map((c) => (
                <ContributionRow key={c.id} c={c} />
              ))}
            </ul>
          ) : (
            <EmptyState icon={<KeyRound className="size-6" />} title="No handovers expected">
              Contributions you accept will wait here until you confirm they arrived.
            </EmptyState>
          )}
        </section>

        <section aria-labelledby="req-h" className="min-w-0">
          <h2 id="req-h" className="mb-3 flex items-center gap-2 text-2xl font-semibold">
            <ClipboardList className="size-6 text-green" aria-hidden /> Your requests
          </h2>
          {active.length ? (
            <ul className="grid gap-3">
              {active.map((r) => {
                const p = progressOf(state, r)
                return (
                  <li key={r.id}>
                    <Card className="relative p-4 transition-colors hover:border-green/40">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm text-muted">{fmtDate(r.date, today)}</p>
                        <RequestBadge status={p.status} />
                      </div>
                      <h3 className="mt-1 text-lg font-semibold">
                        <a href={href(`/r/${r.id}`)} className="after:absolute after:inset-0">
                          {r.title}
                        </a>
                      </h3>
                      <p className="mb-3 text-sm text-muted">
                        {fmtNum(p.needed - p.remaining)} of {fmtNum(p.needed)} committed · {fmtNum(p.remaining)} still needed
                      </p>
                      <MealMeter p={p} size="sm" showLegend={false} />
                    </Card>
                  </li>
                )
              })}
            </ul>
          ) : (
            <EmptyState icon={<ClipboardList className="size-6" />} title="No active requests" action={<LinkButton href={href('/org/new')}>Post your first need</LinkButton>}>
              Post what you need, and donors near you can pledge toward it.
            </EmptyState>
          )}
          {past.length > 0 && (
            <details className="mt-4 rounded-xl border border-line bg-paper p-4">
              <summary className="cursor-pointer font-semibold">Past & closed requests ({past.length})</summary>
              <ul className="mt-3 grid gap-2">
                {past.map((r) => {
                  const p = progressOf(state, r)
                  return (
                    <li key={r.id} className="flex items-center justify-between gap-2 text-sm">
                      <a href={href(`/r/${r.id}`)} className="font-medium text-green hover:underline">
                        {r.title}
                      </a>
                      <span className="text-muted">{fmtNum(p.delivered)}/{fmtNum(p.needed)} received</span>
                    </li>
                  )
                })}
              </ul>
            </details>
          )}
        </section>
      </div>
    </div>
  )
}
