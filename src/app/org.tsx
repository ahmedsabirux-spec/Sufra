import { useMemo, useState } from 'react'
import { Plus, Inbox, KeyRound, Timer, Bike, BarChart3, Eye, Pencil, XCircle, Lock, Ban, ShieldAlert, CircleDashed } from '../components/icons.tsx'
import { useMutation, useStore, useSession } from '../lib/store.tsx'
import { cancelRequest, closeRequest, contributionsFor, progressOf, taskAct } from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { fmtDate, fmtNum, fmtTime, fmtWindow, unitFor } from '../lib/format.ts'
import { href } from '../lib/router.tsx'
import type { Contribution } from '../lib/types.ts'
import { IncomingCard, RequestRow, TaskCard } from '../components/cards.tsx'
import { Button, Callout, EmptyState, Field, LinkButton, MealMeter, Metric, PlateTable, RequestPill, SectionHead, Sheet, VerifiedMark, cx, inputCls } from '../components/ui.tsx'
import { Art, ART_FOR_MEAL } from '../art/MealArt.tsx'
import { AppPage } from './AppShell.tsx'

function useOrg() {
  const { state } = useStore()
  const { session } = useSession()
  const org = state.organizations.find((o) => o.id === session!.actorId)!
  const reqs = state.requests.filter((r) => r.orgId === org.id)
  const ids = new Set(reqs.map((r) => r.id))
  const cons = state.contributions.filter((c) => ids.has(c.requestId))
  return { org, reqs, cons, state }
}

export function VerificationBanner() {
  const { org } = useOrg()
  if (org.verification === 'verified') return null
  return (
    <div className="mb-6">
      {org.verification === 'pending' ? (
        <Callout tone="warning" icon={<CircleDashed className="size-5" aria-hidden />} title="Verification pending — your requests are hidden from donors">
          You can prepare requests now. They go live automatically once the Sufra team verifies {org.name} (usually within 48 hours). {org.verifiedNote}
        </Callout>
      ) : (
        <Callout tone="danger" icon={<ShieldAlert className="size-5" aria-hidden />} title="Verification declined — you can’t publish requests">
          {org.verifiedNote}
        </Callout>
      )}
    </div>
  )
}

export function OrgOverview() {
  const { org, reqs, cons, state } = useOrg()
  const today = todayIso()
  const active = reqs.filter((r) => r.state === 'active' && r.date >= today)
  const progress = active.map((r) => progressOf(state, r, today))
  const sum = (k: 'needed' | 'committed' | 'accepted' | 'delivered' | 'remaining') => progress.reduce((n, p) => n + p[k], 0)
  const review = cons.filter((c) => c.status === 'pending' || c.status === 'clarification')
  const req = (c: Contribution) => state.requests.find((r) => r.id === c.requestId)!
  const todayHandovers = cons.filter((c) => c.status === 'accepted' && req(c).date === today).sort((a, b) => a.arrivalTime.localeCompare(b.arrivalTime))
  const overdue = cons.filter((c) => c.status === 'accepted' && req(c).date < today)
  const closing = active.filter((r) => progressOf(state, r, today).urgent)
  const delivered = reqs.reduce((n, r) => n + progressOf(state, r, today).delivered, 0)

  const queue: { icon: typeof Inbox; tone: string; title: string; count: number; to: string; hint: string }[] = [
    { icon: Inbox, tone: 'bg-amber-soft text-amber-ink', title: 'Pledges to review', count: review.length, to: '/app/contributions', hint: `${fmtNum(review.reduce((n, c) => n + c.quantity, 0))} meals waiting for a decision` },
    { icon: KeyRound, tone: 'bg-danger-soft text-danger', title: 'Unconfirmed past handovers', count: overdue.length, to: '/app/contributions?tab=handovers', hint: 'Confirm, record partial or mark not received' },
    { icon: Timer, tone: 'bg-clay-soft text-clay', title: 'Requests closing soon', count: closing.length, to: '/app/requests', hint: `${fmtNum(closing.reduce((n, r) => n + progressOf(state, r, today).remaining, 0))} meals still uncovered` },
  ]

  return (
    <AppPage
      title={org.name}
      eyebrow={`${org.coordinator} · coordinator`}
      subtitle={<VerifiedMark org={org} />}
      wide
      actions={
        org.verification !== 'declined' && (
          <LinkButton href={href('/app/requests/new')} variant="give">
            <Plus className="size-4.5" aria-hidden /> New request
          </LinkButton>
        )
      }
    >
      <VerificationBanner />
      {/* Action queue first — what needs a decision now */}
      <section aria-labelledby="q-h">
        <h2 id="q-h" className="sr-only">
          Needs attention
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          {queue.map((q) => (
            <a key={q.title} href={href(q.to)} className={cx('group flex items-center gap-4 rounded-[14px] border p-4 transition-colors', q.count ? 'border-line bg-surface hover:border-green/50' : 'border-dashed border-line bg-transparent')}>
              <span className={cx('grid size-12 shrink-0 place-items-center rounded-2xl', q.count ? q.tone : 'bg-sunken text-ink-3')} aria-hidden>
                <q.icon className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block t-title">{q.title}</span>
                <span className="block t-caption">{q.count ? q.hint : 'Nothing right now'}</span>
              </span>
              <span className={cx('t-metric text-3xl', q.count ? 'text-evergreen' : 'text-ink-3')}>{q.count}</span>
            </a>
          ))}
        </div>
      </section>

      <section aria-labelledby="today-h" className="mt-8 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <SectionHead id="today-h" title="Today’s handovers" action={<a href={href('/app/distribution')} className="t-label text-green hover:underline">Distribution</a>} />
          {todayHandovers.length ? (
            <ol className="space-y-2.5">
              {todayHandovers.map((c) => (
                <li key={c.id} className="grid grid-cols-[64px_minmax(0,1fr)] gap-3">
                  <span className="pt-4 text-end t-label text-evergreen tabular-nums">{fmtTime(c.arrivalTime)}</span>
                  <IncomingCard c={c} />
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState compact art="handover" title="No handovers today">
              Accepted pledges for today appear here in time order.
            </EmptyState>
          )}
        </div>
        <div>
          <SectionHead title="This week’s requests" />
          <div className="grid grid-cols-2 gap-2.5">
            <Metric label="Meals required" value={sum('needed')} hint={`${active.length} active requests`} />
            <Metric label="Still uncovered" value={sum('remaining')} tone="pledged" />
            <Metric label="Accepted" value={sum('accepted')} tone="accepted" hint="awaiting handover" />
            <Metric label="Received (all time)" value={delivered} tone="delivered" hint="confirmed with codes" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <LinkButton href={href('/app/requests/new')} variant="secondary" className={cx(org.verification === 'declined' && 'pointer-events-none opacity-50')}>
              <Plus className="size-4" aria-hidden /> Create request
            </LinkButton>
            <LinkButton href={href('/app/contributions')} variant="secondary">
              <Inbox className="size-4" aria-hidden /> Review pledges
            </LinkButton>
            <LinkButton href={href('/app/distribution')} variant="secondary">
              <Bike className="size-4" aria-hidden /> Volunteers
            </LinkButton>
            <LinkButton href={href('/app/impact')} variant="secondary">
              <BarChart3 className="size-4" aria-hidden /> Progress
            </LinkButton>
          </div>
        </div>
      </section>

      <section aria-labelledby="active-h" className="mt-9">
        <SectionHead id="active-h" title="Active requests" action={<a href={href('/app/requests')} className="t-label text-green hover:underline">All requests</a>} />
        {active.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {active.map((r) => (
              <RequestRow key={r.id} req={r} to={`/app/requests/${r.id}`} />
            ))}
          </div>
        ) : (
          <EmptyState compact art="kitchen" title="No active requests" action={org.verification !== 'declined' && <LinkButton href={href('/app/requests/new')}>Post a meal request</LinkButton>}>
            Post what you need and donors can start pledging toward it.
          </EmptyState>
        )}
      </section>
    </AppPage>
  )
}

const GROUPS = [
  ['attention', 'Needs attention'],
  ['open', 'Open'],
  ['covered', 'Covered'],
  ['past', 'Past & closed'],
] as const

export function OrgRequests() {
  const { org, reqs, state } = useOrg()
  const today = todayIso()
  const [group, setGroup] = useState<(typeof GROUPS)[number][0]>('attention')
  const grouped = useMemo(() => {
    const g: Record<string, typeof reqs> = { attention: [], open: [], covered: [], past: [] }
    for (const r of reqs) {
      const p = progressOf(state, r, today)
      const review = contributionsFor(state, r.id).some((c) => c.status === 'pending' || c.status === 'clarification')
      if (p.overdueHandovers || (review && r.state === 'active') || p.urgent || p.status === 'held') g.attention.push(r)
      else if (p.status === 'open') g.open.push(r)
      else if (['fully-pledged', 'fulfilled'].includes(p.status)) g.covered.push(r)
      else g.past.push(r)
    }
    for (const k in g) g[k].sort((a, b) => a.date.localeCompare(b.date))
    return g
  }, [reqs, state, today])
  const list = grouped[group]
  return (
    <AppPage
      title="Requests"
      subtitle="Every meal need you’ve posted, grouped by what it needs from you."
      wide
      actions={
        org.verification !== 'declined' && (
          <LinkButton href={href('/app/requests/new')} variant="give">
            <Plus className="size-4.5" aria-hidden /> New request
          </LinkButton>
        )
      }
    >
      <VerificationBanner />
      <div role="tablist" aria-label="Request groups" className="scroll-x -mx-4 mb-5 flex gap-2 px-4 sm:mx-0 sm:px-0">
        {GROUPS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={group === k} onClick={() => setGroup(k)} className={cx('inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border-[1.5px] px-4 t-label', group === k ? 'border-evergreen bg-evergreen text-on-dark' : 'border-line bg-surface')}>
            {l}
            <span className={cx('rounded-full px-2 py-0.5 text-xs', group === k ? 'bg-white/15' : 'bg-sunken')}>{grouped[k].length}</span>
          </button>
        ))}
      </div>
      {list.length ? (
        <div role="tabpanel" className="grid gap-3 md:grid-cols-2">
          {list.map((r) => (
            <RequestRow key={r.id} req={r} to={`/app/requests/${r.id}`} />
          ))}
        </div>
      ) : (
        <EmptyState compact art="table" title={group === 'attention' ? 'Nothing needs your attention' : 'No requests here'}>
          {group === 'attention' ? 'Pledges to review, overdue handovers and urgent requests appear here.' : 'Requests move between groups as donors pledge and you confirm deliveries.'}
        </EmptyState>
      )}
      {org.verification !== 'declined' && (
        <LinkButton href={href('/app/requests/new')} variant="give" size="lg" className="fixed end-4 bottom-[calc(80px+env(safe-area-inset-bottom))] z-30 shadow-[var(--shadow-2)] lg:hidden" aria-label="New request">
          <Plus className="size-5" aria-hidden /> New
        </LinkButton>
      )}
    </AppPage>
  )
}

export function RequestManage({ id }: { id: string }) {
  const { org, state } = useOrg()
  const today = todayIso()
  const req = state.requests.find((r) => r.id === id && r.orgId === org.id)
  const [sheet, setSheet] = useState<null | 'close' | 'cancel'>(null)
  const [tab, setTab] = useState<'review' | 'accepted' | 'done'>('review')
  if (!req)
    return (
      <AppPage title="Request" back="/app/requests">
        <EmptyState art="table" title="Request not found" action={<LinkButton href={href('/app/requests')}>All requests</LinkButton>}>
          It may belong to another organization, or the demo data was reset.
        </EmptyState>
      </AppPage>
    )
  const p = progressOf(state, req, today)
  const list = contributionsFor(state, req.id)
  const groups = {
    review: list.filter((c) => c.status === 'pending' || c.status === 'clarification'),
    accepted: list.filter((c) => c.status === 'accepted'),
    done: list.filter((c) => !['pending', 'clarification', 'accepted'].includes(c.status)),
  }
  const editable = req.state === 'active' && !['expired', 'delivered'].includes(p.status)
  return (
    <AppPage
      title={req.title}
      back="/app/requests"
      subtitle={
        <span className="inline-flex flex-wrap items-center gap-2">
          <RequestPill p={p} />
          {fmtDate(req.date, today)} · {fmtWindow(req.windowStart, req.windowEnd)} · {req.area}
        </span>
      }
      wide
      actions={
        <>
          <LinkButton href={href(`/app/r/${req.id}`)} variant="quiet" size="sm">
            <Eye className="size-4" aria-hidden /> Donor view
          </LinkButton>
          {editable && (
            <LinkButton href={href(`/app/requests/${req.id}/edit`)} variant="secondary" size="sm">
              <Pencil className="size-4" aria-hidden /> Edit
            </LinkButton>
          )}
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          {req.state === 'cancelled' && <div className="mb-5"><Callout tone="danger" title="Cancelled">{req.stateNote}</Callout></div>}
          {req.state === 'closed' && <div className="mb-5"><Callout tone="neutral" title="Closed to new pledges">{req.stateNote ?? 'Existing contributions continue as normal.'}</Callout></div>}
          {p.status === 'held' && <div className="mb-5"><Callout tone="warning" title="Hidden from donors until your organization is verified" /></div>}
          {p.overdueHandovers > 0 && <div className="mb-5"><Callout tone="warning" title={`${p.overdueHandovers} handover${p.overdueHandovers > 1 ? 's' : ''} from a past date still unconfirmed`}>Open each one to confirm, record a partial amount, or mark it not received.</Callout></div>}

          <div role="tablist" aria-label="Contributions for this request" className="mb-4 inline-flex rounded-full bg-sunken p-1">
            {(
              [
                ['review', `To review (${groups.review.length})`],
                ['accepted', `Accepted (${groups.accepted.length})`],
                ['done', `Closed (${groups.done.length})`],
              ] as const
            ).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('min-h-11 rounded-full px-4 t-label', tab === k ? 'bg-surface text-evergreen shadow-sm' : 'text-ink-2')}>
                {l}
              </button>
            ))}
          </div>
          {groups[tab].length ? (
            <div role="tabpanel" className="grid gap-2.5">
              {groups[tab].map((c) => (
                <IncomingCard key={c.id} c={c} showRequest={false} />
              ))}
            </div>
          ) : (
            <EmptyState compact icon={<Inbox />} title={tab === 'review' ? 'No pledges to review' : tab === 'accepted' ? 'No accepted contributions yet' : 'No closed contributions'}>
              {tab === 'review' ? 'New pledges from donors appear here.' : tab === 'accepted' ? 'Accept a pledge and it waits here until you confirm receipt.' : 'Received, declined and cancelled contributions appear here.'}
            </EmptyState>
          )}
        </div>
        <aside className="space-y-4">
          <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
            <div className="aspect-[16/7]">
              <Art kind={ART_FOR_MEAL[req.mealType]} decorative />
            </div>
            <div className="p-5">
              <p className="flex items-baseline justify-between">
                <span className="t-label">{req.mealType}</span>
                <span>
                  <span className="t-metric text-3xl text-evergreen">{fmtNum(p.delivered + p.accepted)}</span>
                  <span className="t-small text-ink-3"> / {fmtNum(p.needed)} covered</span>
                </span>
              </p>
              <div className="mt-3">
                <PlateTable p={p} />
              </div>
              <div className="mt-3">
                <MealMeter p={p} unit={unitFor(req.mealType)} />
              </div>
            </div>
          </div>
          <div className="rounded-[14px] border border-line bg-surface p-5 t-small">
            <p className="t-label">Requirements</p>
            <p className="mt-1 text-ink-2">{[...req.dietary, ...req.packaging].join(' · ')}</p>
            <p className="mt-3 flex items-center gap-1.5 t-label">
              <Lock className="size-4 text-green" aria-hidden /> Private instructions
            </p>
            <p className="mt-1 text-ink-2">{req.coordination}</p>
            {req.events.filter((e) => e.kind === 'quantity').map((e) => (
              <p key={e.at} className="mt-2 t-caption">{e.note}</p>
            ))}
          </div>
          {req.state === 'active' && (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => setSheet('close')}>
                <Ban className="size-4" aria-hidden /> Close to new pledges
              </Button>
              <Button variant="danger" size="sm" onClick={() => setSheet('cancel')}>
                <XCircle className="size-4" aria-hidden /> Cancel request
              </Button>
            </div>
          )}
        </aside>
      </div>
      <CloseCancelSheet kind={sheet} onClose={() => setSheet(null)} reqId={req.id} orgId={org.id} live={groups.review.length + groups.accepted.length} />
    </AppPage>
  )
}

function CloseCancelSheet({ kind, onClose, reqId, orgId, live }: { kind: null | 'close' | 'cancel'; onClose: () => void; reqId: string; orgId: string; live: number }) {
  const [note, setNote] = useState('')
  const m = useMutation()
  const cancel = kind === 'cancel'
  return (
    <Sheet
      open={!!kind}
      onClose={onClose}
      title={cancel ? 'Cancel this request?' : 'Close to new pledges?'}
      footer={
        <div className="flex gap-2">
          <Button variant="quiet" onClick={onClose}>
            Keep it open
          </Button>
          <Button
            className="flex-1"
            variant={cancel ? 'danger' : 'primary'}
            loading={m.pending}
            onClick={async () =>
              (await m.run((s) => ({ state: cancel ? cancelRequest(s, reqId, orgId, note) : closeRequest(s, reqId, orgId, note || undefined), result: true }), { success: cancel ? 'Request cancelled. Donors with live pledges were told why.' : 'Closed. Existing contributions continue.' })) && onClose()
            }
          >
            {cancel ? 'Cancel request' : 'Close request'}
          </Button>
        </div>
      }
    >
      <p className="mb-4 t-small text-ink-2">
        {cancel
          ? `${live} live pledge${live === 1 ? '' : 's'} will be cancelled and the donors told your reason. Meals already received stay counted.`
          : 'Donors can’t make new pledges. You can still accept, confirm and decline existing ones.'}
      </p>
      <Field label={cancel ? 'Reason (shown to donors)' : 'Note'} optional={!cancel} error={m.error ?? undefined}>
        {(a) => <textarea {...a} rows={2} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} placeholder={cancel ? 'e.g. Heavy rain — iftar moved indoors and covered by another request' : 'e.g. We have enough for tonight'} />}
      </Field>
    </Sheet>
  )
}

export function OrgContributions({ query }: { query: URLSearchParams }) {
  const { cons, state } = useOrg()
  const today = todayIso()
  const [tab, setTab] = useState<'review' | 'handovers' | 'history'>((query.get('tab') as 'handovers') ?? 'review')
  const req = (c: Contribution) => state.requests.find((r) => r.id === c.requestId)!
  const groups = {
    review: cons.filter((c) => c.status === 'pending' || c.status === 'clarification').sort((a, b) => req(a).date.localeCompare(req(b).date)),
    handovers: cons.filter((c) => c.status === 'accepted').sort((a, b) => (req(a).date + a.arrivalTime).localeCompare(req(b).date + b.arrivalTime)),
    history: cons.filter((c) => !['pending', 'clarification', 'accepted'].includes(c.status)).sort((a, b) => b.history[b.history.length - 1].at.localeCompare(a.history[a.history.length - 1].at)),
  }
  const overdue = groups.handovers.filter((c) => req(c).date < today).length
  return (
    <AppPage title="Contributions" subtitle="Review pledges, track handovers and confirm what arrived." wide>
      <div role="tablist" aria-label="Contributions" className="scroll-x -mx-4 mb-5 flex gap-2 px-4 sm:mx-0 sm:px-0">
        {(
          [
            ['review', 'To review', groups.review.length],
            ['handovers', 'Handovers', groups.handovers.length],
            ['history', 'History', groups.history.length],
          ] as const
        ).map(([k, l, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border-[1.5px] px-4 t-label', tab === k ? 'border-evergreen bg-evergreen text-on-dark' : 'border-line bg-surface')}>
            {l}
            <span className={cx('rounded-full px-2 py-0.5 text-xs', tab === k ? 'bg-white/15' : 'bg-sunken')}>{n}</span>
          </button>
        ))}
      </div>
      {tab === 'handovers' && overdue > 0 && (
        <div className="mb-4">
          <Callout tone="warning" title={`${overdue} handover${overdue > 1 ? 's' : ''} from a past date not confirmed yet`}>
            Confirm each with the donor’s code, record a partial amount, or mark it not received.
          </Callout>
        </div>
      )}
      {groups[tab].length ? (
        <div role="tabpanel" className="grid gap-2.5 lg:grid-cols-2">
          {groups[tab].map((c) => (
            <IncomingCard key={c.id} c={c} />
          ))}
        </div>
      ) : (
        <EmptyState compact art={tab === 'review' ? 'box' : 'handover'} title={tab === 'review' ? 'All caught up' : tab === 'handovers' ? 'No accepted contributions waiting' : 'No history yet'}>
          {tab === 'review' ? 'New pledges appear here the moment donors send them.' : tab === 'handovers' ? 'Accepted pledges wait here until you confirm receipt.' : 'Received, declined and cancelled contributions appear here.'}
        </EmptyState>
      )}
    </AppPage>
  )
}

export function Distribution() {
  const { org, cons, state } = useOrg()
  const today = todayIso()
  const tasks = state.tasks.filter((t) => t.orgId === org.id && t.status !== 'cancelled')
  const m = useMutation()
  const [release, setRelease] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const req = (c: Contribution) => state.requests.find((r) => r.id === c.requestId)!
  const upcoming = cons.filter((c) => c.status === 'accepted' && req(c).date >= today).sort((a, b) => (req(a).date + a.arrivalTime).localeCompare(req(b).date + b.arrivalTime))
  const byDate = upcoming.reduce<Record<string, Contribution[]>>((acc, c) => ((acc[req(c).date] ||= []).push(c), acc), {})
  return (
    <AppPage title="Distribution" subtitle="Upcoming handovers and volunteer collections, in time order." wide>
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <section aria-labelledby="up-h">
          <SectionHead id="up-h" title="Upcoming handovers" />
          {Object.keys(byDate).length ? (
            Object.entries(byDate).map(([d, list]) => (
              <div key={d} className="mb-6">
                <h3 className="mb-2 t-label text-clay">
                  {fmtDate(d, today)} · {fmtNum(list.reduce((n, c) => n + c.quantity, 0))} meals
                </h3>
                <ol className="space-y-2.5">
                  {list.map((c) => (
                    <li key={c.id} className="grid grid-cols-[64px_minmax(0,1fr)] gap-3">
                      <span className="pt-4 text-end t-label tabular-nums">{fmtTime(c.arrivalTime)}</span>
                      <IncomingCard c={c} />
                    </li>
                  ))}
                </ol>
              </div>
            ))
          ) : (
            <EmptyState compact art="handover" title="No upcoming handovers">
              Accepted contributions appear here grouped by day.
            </EmptyState>
          )}
        </section>
        <section aria-labelledby="vol-h">
          <SectionHead id="vol-h" title="Volunteer collections">Request a volunteer from any accepted contribution that you collect.</SectionHead>
          {tasks.length ? (
            <div className="grid gap-3">
              {tasks.map((t) => (
                <div key={t.id}>
                  <TaskCard t={t} to={`/app/c/${t.contributionId}`} />
                  {t.status === 'assigned' && (
                    <p className="mt-1.5 flex flex-wrap items-center justify-between gap-2 px-1 t-caption">
                      <span>Assigned to {state.volunteers.find((v) => v.id === t.volunteerId)?.name}</span>
                      <button onClick={() => setRelease(t.id)} className="min-h-9 rounded-full px-2 font-semibold text-danger hover:bg-danger-soft">
                        Volunteer didn’t show — reassign
                      </button>
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <EmptyState compact art="volunteer" title="No volunteer tasks">
              When a donor can’t deliver, open their contribution and choose “Request a volunteer”.
            </EmptyState>
          )}
        </section>
      </div>
      <Sheet
        open={!!release}
        onClose={() => setRelease(null)}
        title="Reopen this task for another volunteer?"
        footer={
          <Button className="w-full" variant="danger" loading={m.pending} onClick={async () => (await m.run((s) => ({ state: taskAct(s, release!, 'release', 'organization', org.id, note), result: true }), { success: 'Task reopened for other volunteers.' })) && setRelease(null)}>
            Reopen task
          </Button>
        }
      >
        <Field label="What happened?" error={m.error ?? undefined}>
          {(a) => <input {...a} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} placeholder="e.g. No response by 3:30 PM" />}
        </Field>
      </Sheet>
    </AppPage>
  )
}

