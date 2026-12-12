import { VolunteerMemberships } from './volunteers.tsx'
import { useState } from 'react'
import { Bike, MapPin, Lock, Check, Undo2, ShieldCheck, ShieldX, AlertOctagon, Building2, Users, Inbox, ArrowRight, FileCheck2 } from 'lucide-react'
import { useMutation, useStore, useSession } from '../lib/store.tsx'
import { progressOf, resolveIssue, setVerification, taskAct, type TaskAction } from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { fmtAgo, fmtDate, fmtNum, fmtTime, unitFor } from '../lib/format.ts'
import { href } from '../lib/router.tsx'
import { TaskCard } from '../components/cards.tsx'
import { Avatar, Badge, Button, Callout, ContributionPill, EmptyState, Field, LinkButton, Metric, SectionHead, Sheet, VerifiedMark, cx, inputCls } from '../components/ui.tsx'
import { AppPage } from './AppShell.tsx'

/* ================================================================== Volunteer */
export function VolunteerTasks() {
  const { state } = useStore()
  const { session, name } = useSession()
  const [tab, setTab] = useState<'available' | 'mine'>('available')
  const okOrgs = new Set((state.volunteers.find((v) => v.id === session!.actorId)?.memberships ?? []).filter((m) => m.status === 'approved').map((m) => m.orgId))
  const available = state.tasks.filter((t) => t.status === 'open' && okOrgs.has(t.orgId))
  const mine = state.tasks.filter((t) => t.volunteerId === session!.actorId && t.status !== 'cancelled')
  const list = tab === 'available' ? available : mine
  const vol = state.volunteers.find((v) => v.id === session!.actorId)!
  return (
    <AppPage title="Collection tasks" subtitle={`${name} · ${vol.transport} · ${vol.area}`} wide>
      <VolunteerMemberships />
      <div role="tablist" aria-label="Tasks" className="mb-5 inline-flex rounded-full bg-sunken p-1">
        {(
          [
            ['available', `Available (${available.length})`],
            ['mine', `My tasks (${mine.length})`],
          ] as const
        ).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('min-h-11 rounded-full px-5 t-label', tab === k ? 'bg-surface text-evergreen shadow-sm' : 'text-ink-2')}>
            {l}
          </button>
        ))}
      </div>
      {list.length ? (
        <div role="tabpanel" className="grid gap-3 md:grid-cols-2">
          {list.map((t) => (
            <TaskCard key={t.id} t={t} to={`/app/tasks/${t.id}`} />
          ))}
        </div>
      ) : (
        <EmptyState art="volunteer" title={tab === 'available' ? 'No collections need a volunteer right now' : 'You haven’t taken any tasks'} action={tab === 'mine' && available.length > 0 && <Button variant="secondary" onClick={() => setTab('available')}>See available tasks</Button>}>
          {tab === 'available' ? 'Organizations post collection tasks when a donor can’t deliver. Check back in the afternoon before iftar.' : 'Accept an available task to see its private pickup instructions.'}
        </EmptyState>
      )}
      <div className="mt-8">
        <Callout tone="neutral" icon={<Lock className="size-5" aria-hidden />} title="Privacy for volunteers">
          You see only general areas until you accept a task. Exact pickup instructions are shared with the volunteer who takes it — never the homes of people receiving meals.
        </Callout>
      </div>
    </AppPage>
  )
}

export function TaskDetail({ id }: { id: string }) {
  const { state } = useStore()
  const { session } = useSession()
  const today = todayIso()
  const t = state.tasks.find((x) => x.id === id)
  const m = useMutation()
  if (!t)
    return (
      <AppPage title="Task" back="/app/tasks">
        <EmptyState art="volunteer" title="Task not found" action={<LinkButton href={href('/app/tasks')}>All tasks</LinkButton>} />
      </AppPage>
    )
  const c = state.contributions.find((x) => x.id === t.contributionId)!
  const req = state.requests.find((r) => r.id === t.requestId)!
  const org = state.organizations.find((o) => o.id === t.orgId)!
  const donor = state.donors.find((d) => d.id === c.donorId)!
  const mine = t.volunteerId === session!.actorId
  const takenByOther = t.volunteerId && !mine
  const run = (a: TaskAction, msg: string) => m.run((s) => ({ state: taskAct(s, t.id, a, 'volunteer', session!.actorId), result: true }), { success: msg })
  const stages = ['open', 'assigned', 'picked_up', 'dropped_off'] as const
  const idx = stages.indexOf(t.status as (typeof stages)[number])
  return (
    <AppPage title={`Collect ${fmtNum(c.quantity)} ${unitFor(req.mealType, c.quantity)}`} back="/app/tasks" subtitle={`For ${org.name} · ${fmtDate(t.date, today)} at ${fmtTime(t.pickupTime)}`}>
      {takenByOther && <div className="mb-5"><Callout tone="info" title="Another volunteer has taken this task" /></div>}
      {t.status === 'cancelled' && <div className="mb-5"><Callout tone="neutral" title="This task was cancelled">The contribution no longer needs collecting.</Callout></div>}
      <ol className="mb-6 grid grid-cols-4 gap-1.5" aria-label="Task progress">
        {['Open', 'Accepted', 'Picked up', 'Dropped off'].map((s, i) => (
          <li key={s}>
            <span className={cx('block h-2 rounded-full', i <= idx ? 'bg-green' : 'bg-sunken')} />
            <span className={cx('mt-1.5 block text-[12px] font-semibold', i <= idx ? 'text-evergreen' : 'text-ink-3')}>{s}</span>
          </li>
        ))}
      </ol>
      <div className="relative overflow-hidden rounded-[24px] border border-line bg-surface">
        <ol className="space-y-0">
          {[
            ['A', 'Pick up from', mine ? donor.name : 'Donor (shown after you accept)', `Near ${t.pickupArea} · ${fmtTime(t.pickupTime)}`, 'bg-amber-soft text-amber-ink'],
            ['B', 'Drop at', org.name, `${t.dropArea} · before ${fmtTime(req.windowEnd)}`, 'bg-green-soft text-green'],
          ].map(([k, l, n, d, c]) => (
            <li key={k} className="flex gap-4 border-b border-line p-5 last:border-0">
              <span className={`grid size-10 shrink-0 place-items-center rounded-full font-bold ${c}`}>{k}</span>
              <div>
                <p className="t-meta">{l}</p>
                <p className="t-title">{n}</p>
                <p className="flex items-center gap-1 t-small text-ink-2">
                  <MapPin className="size-3.5" aria-hidden /> {d}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className={cx('mt-5 rounded-[24px] p-5', mine ? 'bg-green-soft' : 'border border-dashed border-line-strong')}>
        <h2 className="flex items-center gap-2 t-h3 text-evergreen">
          <Lock className="size-5" aria-hidden /> Pickup instructions
        </h2>
        {mine ? (
          <>
            <p className="mt-2">{t.instructions}</p>
            <p className="mt-3 t-small text-ink-2">At pickup, ask the donor to show their Sufra handover code. Give it to the organization at drop-off so they can confirm receipt.</p>
            <p className="mt-2 t-small text-ink-2">Food: {c.foodDescription} · {c.storage}. Keep it upright and covered.</p>
          </>
        ) : (
          <p className="mt-2 t-small text-ink-2">Shown after you accept the task.</p>
        )}
      </div>
      {m.error && <div className="mt-5"><Callout tone="danger">{m.error}</Callout></div>}
      <div className="mt-6 flex flex-wrap gap-2">
        {t.status === 'open' && (
          <Button size="lg" variant="give" loading={m.pending} onClick={() => run('accept', 'Task accepted. Pickup instructions are now visible.')}>
            <Bike className="size-5" aria-hidden /> Accept this task
          </Button>
        )}
        {mine && t.status === 'assigned' && (
          <>
            <Button size="lg" loading={m.pending} onClick={() => run('picked-up', 'Marked as picked up. The organization can see you’re on the way.')}>
              <Check className="size-5" aria-hidden /> I’ve picked up the food
            </Button>
            <Button variant="quiet" disabled={m.pending} onClick={() => run('withdraw', 'You withdrew. The task is open for other volunteers.')}>
              <Undo2 className="size-4.5" aria-hidden /> I can’t do this anymore
            </Button>
          </>
        )}
        {mine && t.status === 'picked_up' && (
          <Button size="lg" loading={m.pending} onClick={() => run('dropped-off', 'Dropped off. The organization will confirm receipt with the code.')}>
            <Check className="size-5" aria-hidden /> I’ve dropped it off
          </Button>
        )}
        {mine && t.status === 'dropped_off' && <Callout tone="success" title="Thank you! Drop-off recorded">The organization confirms receipt with the donor’s code.</Callout>}
      </div>
    </AppPage>
  )
}

/* ================================================================== Admin */
export function AdminOverview() {
  const { state } = useStore()
  const today = todayIso()
  const pending = state.organizations.filter((o) => o.verification === 'pending')
  const issues = state.issues.filter((i) => !i.resolved)
  const overdue = state.requests.reduce((n, r) => n + progressOf(state, r, today).overdueHandovers, 0)
  const live = state.contributions.filter((c) => ['pending', 'clarification', 'accepted'].includes(c.status))
  const recent = state.contributions
    .flatMap((c) => c.history.map((h) => ({ c, h })))
    .sort((a, b) => b.h.at.localeCompare(a.h.at))
    .slice(0, 8)
  return (
    <AppPage title="Platform overview" eyebrow="Sufra team" subtitle="Verification, issues and contribution health across all organizations." wide>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <a href={href('/app/verification')} className="block"><Metric label="Awaiting verification" value={pending.length} tone={pending.length ? 'pledged' : 'default'} icon={<ShieldCheck className="size-4" aria-hidden />} /></a>
        <a href={href('/app/issues')} className="block"><Metric label="Open issues" value={issues.length} tone={issues.length ? 'pledged' : 'default'} icon={<AlertOctagon className="size-4" aria-hidden />} /></a>
        <Metric label="Live contributions" value={live.length} icon={<Inbox className="size-4" aria-hidden />} />
        <Metric label="Unconfirmed past handovers" value={overdue} icon={<Users className="size-4" aria-hidden />} />
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section>
          <SectionHead title="Organizations" />
          <ul className="grid gap-2.5">
            {state.organizations.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
                <Avatar name={o.name} tone={o.tone} size={40} square />
                <div className="min-w-0 flex-1">
                  <p className="truncate t-title">{o.name}</p>
                  <p className="t-meta">
                    {o.kind} · {state.requests.filter((r) => r.orgId === o.id).length} requests
                  </p>
                </div>
                <VerifiedMark org={o} />
              </li>
            ))}
          </ul>
        </section>
        <section>
          <SectionHead title="Recent activity" />
          <ul className="grid gap-2 rounded-[24px] border border-line bg-surface p-4">
            {recent.map(({ c, h }, i) => (
              <li key={i} className="flex items-center justify-between gap-3 t-small">
                <a href={href(`/app/c/${c.id}`)} className="min-w-0 truncate hover:underline">
                  <ContributionPill status={h.status} /> <span className="text-ink-2">{state.donors.find((d) => d.id === c.donorId)?.name} · {c.quantity} meals</span>
                </a>
                <span className="shrink-0 t-caption">{fmtAgo(h.at)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AppPage>
  )
}

export function AdminVerification() {
  const { state } = useStore()
  const pending = state.organizations.filter((o) => o.verification === 'pending')
  const reviewed = state.organizations.filter((o) => o.verification !== 'pending')
  const [decide, setDecide] = useState<{ id: string; d: 'verified' | 'declined' } | null>(null)
  const [note, setNote] = useState('')
  const m = useMutation()
  const org = decide && state.organizations.find((o) => o.id === decide.id)
  return (
    <AppPage title="Verification" subtitle="Requests from unverified organizations stay hidden from donors until you approve them." wide>
      <SectionHead title={`Awaiting review (${pending.length})`} />
      {pending.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {pending.map((o) => (
            <article key={o.id} className="rounded-[24px] border border-line bg-surface p-5">
              <div className="flex items-start gap-3">
                <Avatar name={o.name} tone={o.tone} size={48} square />
                <div>
                  <h3 className="t-h3 text-evergreen">{o.name}</h3>
                  <p className="t-meta">
                    {o.kind} · {o.area} · {o.coordinator}
                  </p>
                </div>
              </div>
              <p className="mt-3 t-small text-ink-2">{o.about}</p>
              <dl className="mt-3 grid gap-1.5 rounded-2xl bg-sunken p-3 t-small">
                <div><dt className="inline font-semibold">Contact: </dt><dd className="inline">{o.coordinator}{o.contactPhone ? ` · ${o.contactPhone}` : ''}</dd></div>
                <div><dt className="inline font-semibold">Registration: </dt><dd className="inline">{o.regNumber || 'Not provided'}</dd></div>
                <div><dt className="inline font-semibold">Serving since: </dt><dd className="inline">{o.servesSince}</dd></div>
                <div>
                  <dt className="font-semibold">Documents</dt>
                  <dd>
                    {o.documents?.length ? (
                      <ul className="mt-1 grid gap-1">
                        {o.documents.map((d) => (
                          <li key={d.id} className="flex items-center gap-2"><FileCheck2 className="size-4 shrink-0 text-green" aria-hidden /> {d.kind}: {d.fileName} <span className="t-caption">({d.sizeKb >= 1024 ? `${(d.sizeKb / 1024).toFixed(1)} MB` : `${d.sizeKb} KB`})</span></li>
                        ))}
                      </ul>
                    ) : 'None uploaded'}
                  </dd>
                </div>
                <div><dt className="inline font-semibold">Held requests: </dt><dd className="inline">{state.requests.filter((r) => r.orgId === o.id).length}</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={() => { setDecide({ id: o.id, d: 'verified' }); setNote('') }}>
                  <ShieldCheck className="size-4.5" aria-hidden /> Verify
                </Button>
                <Button variant="danger" onClick={() => { setDecide({ id: o.id, d: 'declined' }); setNote('') }}>
                  <ShieldX className="size-4.5" aria-hidden /> Decline
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState compact icon={<ShieldCheck />} title="No organizations waiting">
          New registrations appear here.
        </EmptyState>
      )}
      <div className="mt-9">
        <SectionHead title="Reviewed" />
        <ul className="grid gap-2.5 md:grid-cols-2">
          {reviewed.map((o) => (
            <li key={o.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
              <Building2 className="size-5 text-ink-3" aria-hidden />
              <span className="flex-1 t-title">{o.name}</span>
              <VerifiedMark org={o} />
            </li>
          ))}
        </ul>
      </div>
      <Sheet
        open={!!decide}
        onClose={() => setDecide(null)}
        title={decide?.d === 'verified' ? `Verify ${org?.name}?` : `Decline ${org?.name}?`}
        footer={
          <Button className="w-full" variant={decide?.d === 'verified' ? 'primary' : 'danger'} loading={m.pending} onClick={async () => (await m.run((s) => ({ state: setVerification(s, decide!.id, decide!.d, note), result: true }), { success: decide!.d === 'verified' ? 'Verified. Their requests are now visible to donors.' : 'Declined. The organization can see your reason.' })) && setDecide(null)}>
            {decide?.d === 'verified' ? 'Verify organization' : 'Decline verification'}
          </Button>
        }
      >
        <p className="mb-4 t-small text-ink-2">{decide?.d === 'verified' ? 'Their held requests go live to donors immediately.' : 'They won’t be able to publish requests. Explain what to fix.'}</p>
        <Field label={decide?.d === 'verified' ? 'What did you check?' : 'Reason (shown to the organization)'} optional={decide?.d === 'verified'} error={m.error ?? undefined}>
          {(a) => <textarea {...a} rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />}
        </Field>
      </Sheet>
    </AppPage>
  )
}

export function AdminIssues() {
  const { state } = useStore()
  const [resolve, setResolve] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const m = useMutation()
  const open = state.issues.filter((i) => !i.resolved)
  const closed = state.issues.filter((i) => i.resolved)
  const Row = ({ i }: { i: (typeof state.issues)[number] }) => {
    const c = state.contributions.find((x) => x.id === i.contributionId)!
    const req = state.requests.find((r) => r.id === c.requestId)!
    const org = state.organizations.find((o) => o.id === req.orgId)!
    const donor = state.donors.find((d) => d.id === c.donorId)!
    return (
      <article className="rounded-[24px] border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={i.resolved ? 'success' : 'warning'}>{i.resolved ? 'Resolved' : 'Open'}</Badge>
          <Badge>{i.kind}</Badge>
          <span className="t-caption">Raised by {i.raisedBy === 'donor' ? donor.name : org.name} · {fmtAgo(i.at)}</span>
        </div>
        <p className="mt-3 text-ink">“{i.note}”</p>
        <p className="mt-2 t-small text-ink-2">
          {donor.name} → {org.name} · {c.quantity} meals · <ContributionPill status={c.status} />
        </p>
        {i.resolution && <p className="mt-2 t-small"><b>Resolution:</b> {i.resolution}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <LinkButton href={href(`/app/c/${c.id}`)} variant="secondary" size="sm">
            View contribution <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
          </LinkButton>
          {!i.resolved && (
            <Button size="sm" onClick={() => { setResolve(i.id); setNote('') }}>
              <Check className="size-4" aria-hidden /> Resolve
            </Button>
          )}
        </div>
      </article>
    )
  }
  return (
    <AppPage title="Issues" subtitle="Disputed deliveries, no-shows and food concerns raised by donors or organizations." wide>
      {open.length ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {open.map((i) => (
            <Row key={i.id} i={i} />
          ))}
        </div>
      ) : (
        <EmptyState compact icon={<AlertOctagon />} title="No open issues">
          Reports from donors and organizations appear here.
        </EmptyState>
      )}
      {closed.length > 0 && (
        <div className="mt-9">
          <SectionHead title="Resolved" />
          <div className="grid gap-3 lg:grid-cols-2">
            {closed.map((i) => (
              <Row key={i.id} i={i} />
            ))}
          </div>
        </div>
      )}
      <Sheet open={!!resolve} onClose={() => setResolve(null)} title="Resolve issue" footer={<Button className="w-full" loading={m.pending} onClick={async () => (await m.run((s) => ({ state: resolveIssue(s, resolve!, note), result: true }), { success: 'Issue resolved.' })) && setResolve(null)}>Mark resolved</Button>}>
        <Field label="Resolution note" hint="e.g. “Called both sides — guard confirmed receiving 20 rolls; organization will update records.”" error={m.error ?? undefined}>
          {(a) => <textarea {...a} rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />}
        </Field>
      </Sheet>
    </AppPage>
  )
}
