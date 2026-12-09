import { useStore } from '../lib/store.tsx'
import { impactOf, progressOf } from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { fmtNum } from '../lib/format.ts'
import { Avatar, Callout, Metric } from './ui.tsx'
import { PackageCheck, CheckCircle2, Hourglass } from 'lucide-react'

export function ImpactView({ scope }: { scope?: { donorId?: string; orgId?: string } }) {
  const { state } = useStore()
  const today = todayIso()
  const reqIds = scope?.orgId ? new Set(state.requests.filter((r) => r.orgId === scope.orgId).map((r) => r.id)) : null
  const filter = scope?.donorId ? (c: { donorId: string }) => c.donorId === scope.donorId : reqIds ? (c: { requestId: string }) => reqIds.has(c.requestId) : undefined
  const i = impactOf(state, filter as never)
  const sample = impactOf(state, (c) => c.isDemo && (!filter || (filter as (x: typeof c) => boolean)(c)))
  const demoCreated = i.mealsDelivered - sample.mealsDelivered
  const reqs = state.requests.filter((r) => !reqIds || reqIds.has(r.id))
  const tablesCovered = reqs.filter((r) => ['fulfilled', 'delivered'].includes(progressOf(state, r, today).status)).length
  const funnelMax = Math.max(1, i.mealsPledged)

  const byOrg = state.organizations
    .filter((o) => !scope?.orgId || o.id === scope.orgId)
    .map((o) => {
      const ids = new Set(state.requests.filter((r) => r.orgId === o.id).map((r) => r.id))
      return { o, imp: impactOf(state, (c) => ids.has(c.requestId) && (!scope?.donorId || c.donorId === scope.donorId)) }
    })
    .filter((x) => x.imp.mealsPledged > 0)
    .sort((a, b) => b.imp.mealsDelivered - a.imp.mealsDelivered)
  const max = Math.max(1, ...byOrg.map((x) => x.imp.mealsPledged))

  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric tone="pledged" icon={<Hourglass className="size-4" aria-hidden />} label="Meals pledged" value={i.mealsPledged} hint="Offered by donors; excludes declined, cancelled and not-received" />
        <Metric tone="accepted" icon={<CheckCircle2 className="size-4" aria-hidden />} label="Meals accepted" value={i.mealsAccepted} hint="Agreed by an organization (includes those since received)" />
        <Metric tone="delivered" icon={<PackageCheck className="size-4" aria-hidden />} label="Meals delivered" value={i.mealsDelivered} hint="Confirmed with a handover code. Partial receipts count only what arrived." />
      </div>

      <section aria-labelledby="funnel-h" className="rounded-[24px] border border-line bg-surface p-5 sm:p-6">
        <h2 id="funnel-h" className="t-h3 text-evergreen">
          From pledge to plate
        </h2>
        <p className="mt-1 t-small text-ink-3">Each bar is the share of pledged meals that reached that stage.</p>
        <div className="mt-5 space-y-3">
          {[
            ['Pledged', i.mealsPledged, 'hatch'],
            ['Accepted', i.mealsAccepted, 'bg-green-600'],
            ['Delivered', i.mealsDelivered, 'bg-evergreen'],
          ].map(([l, v, c]) => (
            <div key={l as string} className="grid grid-cols-[88px_minmax(0,1fr)_64px] items-center gap-3">
              <span className="t-label">{l as string}</span>
              <span className="h-5 overflow-hidden rounded-full bg-sunken">
                <span className={`block h-full rounded-full ${c} transition-[width] duration-700`} style={{ width: `${((v as number) / funnelMax) * 100}%` }} />
              </span>
              <span className="text-end t-metric text-lg tabular-nums">{fmtNum(v as number)}</span>
            </div>
          ))}
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 sm:grid-cols-4">
          {[
            ['Tables covered', tablesCovered, 'Requests fully accepted or received'],
            ['Completed handovers', i.completedContributions, 'Confirmed with a code'],
            ['Partial deliveries', i.partialDeliveries, 'Only the received part counts'],
            ['Donors with delivered meals', i.contributors, 'Individuals and businesses'],
          ].map(([l, v, d]) => (
            <div key={l as string}>
              <dt className="t-meta">{l as string}</dt>
              <dd className="t-metric text-2xl text-evergreen">{fmtNum(v as number)}</dd>
              <dd className="t-caption">{d as string}</dd>
            </div>
          ))}
        </dl>
      </section>

      {byOrg.length > 0 && (
        <section aria-labelledby="org-h" className="rounded-[24px] border border-line bg-surface p-5 sm:p-6">
          <h2 id="org-h" className="t-h3 text-evergreen">
            By organization
          </h2>
          <p className="mt-1 t-small text-ink-3">Bar length = meals pledged (scale: {fmtNum(max)} meals). Dark = delivered, mid green = accepted, hatched = awaiting review.</p>
          <ul className="mt-5 space-y-4">
            {byOrg.map(({ o, imp }) => (
              <li key={o.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <Avatar name={o.name} tone={o.tone} size={36} square />
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="t-label">{o.name}</span>
                    <span className="t-meta tabular-nums">
                      <b className="text-ink">{fmtNum(imp.mealsDelivered)}</b> delivered · {fmtNum(imp.mealsAccepted)} accepted · {fmtNum(imp.mealsPledged)} pledged
                    </span>
                  </div>
                  <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-sunken" aria-hidden>
                    <div className="flex h-full" style={{ width: `${(imp.mealsPledged / max) * 100}%` }}>
                      <span className="bg-evergreen" style={{ width: `${(imp.mealsDelivered / imp.mealsPledged) * 100}%` }} />
                      <span className="bg-green-600" style={{ width: `${((imp.mealsAccepted - imp.mealsDelivered) / imp.mealsPledged) * 100}%` }} />
                      <span className="hatch flex-1" />
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Callout tone="warning" title="Where these numbers come from">
        <ul className="mt-1 list-disc space-y-1 ps-5">
          <li>
            <b>Sample data</b> (fictional, seeded for the demo): {fmtNum(sample.mealsDelivered)} delivered meals.
          </li>
          <li>
            <b>Created by you in this browser’s demo</b>: {fmtNum(Math.max(0, demoCreated))} delivered meals.
          </li>
          <li>
            <b>Real-world verified contributions</b>: 0. Sufra hasn’t run with real organizations yet.
          </li>
        </ul>
      </Callout>
    </div>
  )
}
