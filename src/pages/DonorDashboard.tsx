import { Compass, HandHeart, History } from 'lucide-react'
import { useStore } from '../lib/store.tsx'
import { impactOf } from '../lib/domain.ts'
import { href } from '../lib/router.tsx'
import { DEMO_PEOPLE } from '../lib/seed.ts'
import { EmptyState, LinkButton, PageHeader, Stat } from '../components/ui.tsx'
import { ContributionRow } from '../components/ContributionRow.tsx'
import { NeedsRole } from './NeedsRole.tsx'

export default function DonorDashboard() {
  const { state, session } = useStore()
  if (session?.role !== 'donor') return <NeedsRole role="donor" />
  const donor = state.donors.find((d) => d.id === session.actorId)!
  const mine = state.contributions.filter((c) => c.donorId === donor.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const active = mine.filter((c) => ['pending', 'clarification', 'accepted'].includes(c.status))
  const history = mine.filter((c) => !['pending', 'clarification', 'accepted'].includes(c.status))
  const impact = impactOf(state, (c) => c.donorId === donor.id)
  const needsAction = active.filter((c) => c.status === 'clarification' || c.status === 'accepted').length

  return (
    <div>
      <PageHeader
        eyebrow={`${donor.kind} · ${DEMO_PEOPLE[donor.id]}`}
        title={`Assalamu alaikum, ${donor.name.split(' ')[0]}`}
        actions={
          <LinkButton href={href('/explore')} variant="amber" className="min-h-12 px-5">
            <Compass className="size-5" aria-hidden /> Find a need
          </LinkButton>
        }
      >
        {needsAction ? `${needsAction} contribution${needsAction > 1 ? 's need' : ' needs'} your attention.` : 'Here’s what has happened to the meals you pledged.'}
      </PageHeader>

      <div className="mb-8 grid grid-cols-3 gap-3">
        <Stat label="Pledged" value={impact.mealsPledged} hint="meals, all statuses" tone="pending" />
        <Stat label="Accepted" value={impact.mealsAccepted} hint="by organizations" />
        <Stat label="Delivered" value={impact.mealsDelivered} hint="confirmed received" tone="verified" />
      </div>

      <section aria-labelledby="active-h" className="mb-8">
        <h2 id="active-h" className="mb-3 flex items-center gap-2 text-2xl font-semibold">
          <HandHeart className="size-6 text-green" aria-hidden /> In progress
        </h2>
        {active.length ? (
          <ul className="grid gap-2.5 md:grid-cols-2">
            {active.map((c) => (
              <ContributionRow key={c.id} c={c} show="request" />
            ))}
          </ul>
        ) : (
          <EmptyState icon={<HandHeart className="size-6" />} title="Nothing in progress" action={<LinkButton href={href('/explore')}>Explore meal needs</LinkButton>}>
            Pick a need and pledge any amount. Even 10 meals helps fill a table.
          </EmptyState>
        )}
      </section>

      <section aria-labelledby="hist-h">
        <h2 id="hist-h" className="mb-3 flex items-center gap-2 text-2xl font-semibold">
          <History className="size-6 text-green" aria-hidden /> History
        </h2>
        {history.length ? (
          <ul className="grid gap-2.5 md:grid-cols-2">
            {history.map((c) => (
              <ContributionRow key={c.id} c={c} show="request" />
            ))}
          </ul>
        ) : (
          <p className="text-muted">Delivered, declined and cancelled contributions will appear here.</p>
        )}
      </section>
    </div>
  )
}
