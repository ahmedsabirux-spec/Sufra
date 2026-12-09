import { useStore } from '../lib/store.tsx'
import { impactOf, progressOf } from '../lib/domain.ts'
import { fmtNum } from '../lib/format.ts'
import { href } from '../lib/router.tsx'
import { Callout, Card, PageHeader, Stat } from '../components/ui.tsx'

export default function Impact() {
  const { state } = useStore()
  const i = impactOf(state)
  const byOrg = state.organizations
    .map((o) => {
      const ids = new Set(state.requests.filter((r) => r.orgId === o.id).map((r) => r.id))
      return { o, imp: impactOf(state, (c) => ids.has(c.requestId)) }
    })
    .sort((a, b) => b.imp.mealsDelivered - a.imp.mealsDelivered)
  const max = Math.max(1, ...byOrg.map((x) => x.imp.mealsPledged))
  const fulfilled = state.requests.filter((r) => ['fulfilled', 'delivered'].includes(progressOf(state, r).status)).length

  return (
    <div>
      <PageHeader eyebrow="Community impact" title="What’s been pledged, and what arrived">
        Sufra keeps three numbers apart. <strong className="text-ink">Delivered</strong> only counts meals the receiving organization
        confirmed with the donor’s handover code. Each contribution is counted once.
      </PageHeader>
      <div className="mb-6">
        <Callout tone="amber" title="Demonstration data">
          These figures come from sample activity in this demo and from what you do in this browser. They are not real-world results.
        </Callout>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Meals pledged" value={i.mealsPledged} hint="All active pledges, excluding declined and cancelled" tone="pending" />
        <Stat label="Meals accepted" value={i.mealsAccepted} hint="Accepted by organizations, including delivered" />
        <Stat label="Meals delivered" value={i.mealsDelivered} hint="Confirmed received with a handover code" tone="verified" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Completed contributions" value={i.completedContributions} />
        <Stat label="Donors with delivered meals" value={i.contributors} />
        <Stat label="Active organizations" value={i.activeOrganizations} />
        <Stat label="Requests fully covered" value={fulfilled} />
      </div>

      <Card as="section" className="mt-8 p-5 sm:p-6">
        <h2 className="text-2xl font-semibold">By organization</h2>
        <p className="mt-1 text-sm text-muted">Bar length shows meals pledged. The dark part shows meals delivered.</p>
        <ul className="mt-5 space-y-4">
          {byOrg.map(({ o, imp }) => (
            <li key={o.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-semibold">{o.name}</span>
                <span className="text-muted tabular-nums">
                  <strong className="text-ink">{fmtNum(imp.mealsDelivered)}</strong> delivered · {fmtNum(imp.mealsAccepted)} accepted · {fmtNum(imp.mealsPledged)} pledged
                </span>
              </div>
              <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-cream-200" aria-hidden>
                <div className="flex h-full" style={{ width: `${(imp.mealsPledged / max) * 100}%` }}>
                  <span className="bg-evergreen" style={{ width: `${imp.mealsPledged ? (imp.mealsDelivered / imp.mealsPledged) * 100 : 0}%` }} />
                  <span className="bg-green-600" style={{ width: `${imp.mealsPledged ? ((imp.mealsAccepted - imp.mealsDelivered) / imp.mealsPledged) * 100 : 0}%` }} />
                  <span className="hatch flex-1" />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card as="section" className="mt-6 p-5 sm:p-6">
        <h2 className="text-2xl font-semibold">How we count</h2>
        <ol className="mt-3 grid gap-3 text-ink/85 sm:grid-cols-3">
          <li><strong className="text-ink">Pledged:</strong> a donor offered meals toward a specific need. It holds those meals so others don’t over-give.</li>
          <li><strong className="text-ink">Accepted:</strong> the organization agreed to receive them and shared handover details.</li>
          <li><strong className="text-ink">Delivered:</strong> the organization entered the donor’s code at handover. Only this counts as impact.</li>
        </ol>
        <p className="mt-4 text-sm text-muted">
          Declined or cancelled pledges free up their meals for other donors. <a className="font-semibold text-green underline" href={href('/explore')}>See open needs</a>.
        </p>
      </Card>
    </div>
  )
}
