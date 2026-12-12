import { useState } from 'react'
import { ArrowRight, Compass, HandHeart, Sparkles } from 'lucide-react'
import { useStore, useSession } from '../lib/store.tsx'
import { impactOf, progressOf } from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { href } from '../lib/router.tsx'
import { nextStep } from '../lib/nextStep.ts'
import { useT } from '../lib/i18n.ts'
import { ContributionCard, MealCard, OrgCard } from '../components/cards.tsx'
import { ExploreView } from '../components/ExploreView.tsx'
import { Art } from '../art/MealArt.tsx'
import { CountUp } from '../site/Landing.tsx'
import { ImpactView } from '../components/ImpactView.tsx'
import { EmptyState, LinkButton, Metric, SectionHead, SkeletonList, cx } from '../components/ui.tsx'
import { AppPage } from './AppShell.tsx'

const ACTIVE = ['pending', 'clarification', 'accepted']

export function DonorHome() {
  const { state, loading } = useStore()
  const { session, name } = useSession()
  const today = todayIso()
  const mine = state.contributions.filter((c) => c.donorId === session!.actorId)
  const withStep = mine.map((c) => {
    const req = state.requests.find((r) => r.id === c.requestId)!
    return { c, req, step: nextStep(state, c, req, 'donor', today) }
  })
  const todo = withStep.filter((x) => x.step.who === 'you' && ACTIVE.includes(x.c.status))
  const waiting = withStep.filter((x) => x.step.who !== 'you' && ACTIVE.includes(x.c.status))
  const needs = state.requests
    .map((r) => ({ r, p: progressOf(state, r, today) }))
    .filter((x) => x.p.status === 'open')
    .sort((a, b) => Number(b.p.urgent) - Number(a.p.urgent) || a.r.date.localeCompare(b.r.date))
  const givenTo = new Set(mine.map((c) => state.requests.find((r) => r.id === c.requestId)!.orgId))
  const orgs = state.organizations.filter((o) => o.verification === 'verified').sort((a, b) => Number(givenTo.has(b.id)) - Number(givenTo.has(a.id)))
  const imp = impactOf(state, (c) => c.donorId === session!.actorId)
  const first = name.split(' ')[0]

  return (
    <AppPage title={`Assalamu alaikum, ${first}`} subtitle={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} wide>
      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="group on-dark relative isolate overflow-hidden rounded-[28px] bg-evergreen p-6 text-on-dark animate-rise">
          <div className="absolute inset-0 -z-10 opacity-45" aria-hidden>
            <div className="kenburns h-full w-full">
              <Art kind="table" decorative />
            </div>
          </div>
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-evergreen via-evergreen/85 to-evergreen/30" aria-hidden />
          <p className="t-label text-on-dark-2">Open needs right now</p>
          <p className="mt-1 t-metric text-5xl"><CountUp to={needs.reduce((n, x) => n + x.p.remaining, 0)} /></p>
          <p className="mt-1 t-small text-on-dark-2">meals across {needs.length} verified requests · {needs.filter((x) => x.p.urgent).length} urgent</p>
          <LinkButton href={href('/app/explore')} variant="give" className="mt-5">
            <HandHeart className="size-4.5" aria-hidden /> Contribute meals
          </LinkButton>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          <Metric label="Pledged" value={imp.mealsPledged} tone="pledged" />
          <Metric label="Accepted" value={imp.mealsAccepted} tone="accepted" />
          <Metric label="Received" value={imp.mealsDelivered} tone="delivered" />
        </div>
      </section>

      {todo.length > 0 && (
        <section aria-labelledby="todo-h" className="mt-8">
          <SectionHead id="todo-h" title={`Needs your action (${todo.length})`} />
          <div className="stagger grid gap-3 md:grid-cols-2">
            {todo.map(({ c }) => (
              <ContributionCard key={c.id} c={c} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="needs-h" className="mt-9">
        <SectionHead
          id="needs-h"
          title="Needs closing soon"
          action={
            <a href={href('/app/explore')} className="inline-flex min-h-10 items-center gap-1 t-label text-green hover:underline">
              See all <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
            </a>
          }
        />
        {loading ? (
          <SkeletonList rows={3} card />
        ) : needs.length ? (
          <div className="scroll-x -mx-4 flex snap-x snap-mandatory gap-4 px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:px-0">
            {needs.slice(0, 6).map(({ r }) => (
              <div key={r.id} className="w-[80vw] max-w-[320px] shrink-0 snap-start lg:w-auto lg:max-w-none">
                <MealCard req={r} to={`/app/r/${r.id}`} />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState compact art="table" title="Every table is covered right now">
            New needs usually appear in the afternoon. We’ll show them here.
          </EmptyState>
        )}
      </section>

      {waiting.length > 0 && (
        <section aria-labelledby="cur-h" className="mt-9">
          <SectionHead id="cur-h" title="In progress" action={<a href={href('/app/giving')} className="inline-flex min-h-10 items-center t-label text-green hover:underline">My giving</a>} />
          <div className="stagger grid gap-3 md:grid-cols-2">
            {waiting.map(({ c }) => (
              <ContributionCard key={c.id} c={c} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="orgs-h" className="mt-9">
        <SectionHead id="orgs-h" title="Organizations you can support">
          {givenTo.size ? 'Ones you’ve given to before appear first.' : 'All verified by the Sufra team (sample organizations).'}
        </SectionHead>
        <div className="scroll-x -mx-4 flex snap-x gap-4 px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:px-0">
          {orgs.map((o) => (
            <div key={o.id} className="w-[80vw] max-w-[320px] shrink-0 snap-start lg:w-auto lg:max-w-none">
              <OrgCard org={o} to={`/app/explore`} />
            </div>
          ))}
        </div>
      </section>
    </AppPage>
  )
}

export function DonorExplore() {
  const t = useT()
  return (
    <AppPage title={t('Explore')} subtitle="Verified iftar needs. Give the whole amount or part of it." wide>
      <ExploreView base="/app" />
    </AppPage>
  )
}

export function DonorGiving() {
  const { state } = useStore()
  const { session } = useSession()
  const [tab, setTab] = useState<'active' | 'history'>('active')
  const mine = state.contributions.filter((c) => c.donorId === session!.actorId).sort((a, b) => b.history[b.history.length - 1].at.localeCompare(a.history[a.history.length - 1].at))
  const active = mine.filter((c) => ACTIVE.includes(c.status))
  const history = mine.filter((c) => !ACTIVE.includes(c.status))
  const list = tab === 'active' ? active : history
  return (
    <AppPage title="My giving" subtitle="Every meal you’ve pledged, and what happened to it." wide>
      <div role="tablist" aria-label="Contributions" className="mb-5 inline-flex rounded-full bg-sunken p-1">
        {(
          [
            ['active', `In progress (${active.length})`],
            ['history', `History (${history.length})`],
          ] as const
        ).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('min-h-11 rounded-full px-5 t-label transition-colors', tab === k ? 'bg-surface text-evergreen shadow-sm' : 'text-ink-2')}>
            {l}
          </button>
        ))}
      </div>
      {list.length ? (
        <div className="stagger grid gap-3 md:grid-cols-2" role="tabpanel">
          {list.map((c) => (
            <ContributionCard key={c.id} c={c} />
          ))}
        </div>
      ) : tab === 'active' ? (
        <EmptyState art="box" title="Nothing in progress" action={<LinkButton href={href('/app/explore')}><Compass className="size-4.5" aria-hidden /> Find a need</LinkButton>}>
          Pick a verified need and pledge any amount. Even 10 meals helps fill a table.
        </EmptyState>
      ) : (
        <EmptyState art="handover" title="No completed contributions yet">
          Received, declined and cancelled contributions will appear here.
        </EmptyState>
      )}
    </AppPage>
  )
}

export function DonorImpact() {
  const { session } = useSession()
  return (
    <AppPage title="Your impact" subtitle={<span className="inline-flex items-center gap-1.5"><Sparkles className="size-4 text-amber-ink" aria-hidden /> Only meals the organization confirmed count as received.</span>} wide>
      <ImpactView scope={{ donorId: session!.actorId }} />
      <div className="mt-10">
        <SectionHead title="Community impact" />
        <p className="mb-4 t-small text-ink-2">The same three numbers across everyone on Sufra.</p>
        <ImpactView />
      </div>
    </AppPage>
  )
}
