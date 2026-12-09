import { useState, type ReactNode } from 'react'
import {
  Check,
  X,
  MessageCircleQuestion,
  KeyRound,
  Ban,
  Clock,
  Send,
  Lock,
  Bike,
  Flag,
  PartyPopper,
  Lightbulb,
  CircleSlash,
  MessageSquare,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react'
import { useMutation, useStore, useSession } from '../lib/store.tsx'
import { act, canDo, canSeeCoordination, createTask, MAX_CODE_ATTEMPTS, progressOf, raiseIssue, safetyWarnings, type ContributionAction } from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { nextStep } from '../lib/nextStep.ts'
import { fmtAgo, fmtDate, fmtNum, fmtTime, fmtWindow, unitFor } from '../lib/format.ts'
import { href } from '../lib/router.tsx'
import type { Contribution, Issue, MealRequest } from '../lib/types.ts'
import { Art, ART_FOR_MEAL } from '../art/MealArt.tsx'
import { Badge, Button, Callout, ChoiceGroup, ContributionPill, EmptyState, Field, LinkButton, MealMeter, Sheet, cx, inputCls } from '../components/ui.tsx'
import { AppPage } from './AppShell.tsx'

type SheetKind = null | 'clarify' | 'decline' | 'cancel' | 'reschedule' | 'not-received' | 'issue' | 'volunteer' | 'message'

export default function ContributionPage({ id, isNew }: { id: string; isNew?: boolean }) {
  const { state } = useStore()
  const { session } = useSession()
  const today = todayIso()
  const c = state.contributions.find((x) => x.id === id)
  if (!c)
    return (
      <AppPage title="Contribution" back="/app">
        <EmptyState art="box" title="This contribution isn’t available" action={<LinkButton href={href('/app')}>Go to my home</LinkButton>}>
          It may have been removed, or the demo data was reset in this browser.
        </EmptyState>
      </AppPage>
    )
  const req = state.requests.find((r) => r.id === c.requestId)!
  const org = state.organizations.find((o) => o.id === req.orgId)!
  const donor = state.donors.find((d) => d.id === c.donorId)!
  const role = session?.role
  const isOrg = role === 'organization' && session!.actorId === org.id
  const isDonor = role === 'donor' && session!.actorId === donor.id
  const isAdmin = role === 'admin'
  if (!isOrg && !isDonor && !isAdmin)
    return (
      <AppPage title="Contribution" back="/app">
        <Callout tone="info" title="This contribution is private" action={<LinkButton href={href('/app/profile')}>Switch account</LinkButton>}>
          Only the donor ({donor.name}), the receiving organization ({org.name}) and the Sufra team can see it.
        </Callout>
      </AppPage>
    )

  const unit = unitFor(req.mealType, c.quantity)
  const step = nextStep(state, c, req, isOrg ? 'organization' : 'donor', today)
  const partial = c.status === 'completed' && (c.receivedQuantity ?? c.quantity) < c.quantity

  return (
    <AppPage
      title={`${fmtNum(c.quantity)} ${unit} · ${isOrg ? donor.name : org.name}`}
      eyebrow={isOrg ? 'Incoming contribution' : isAdmin ? 'Contribution (Sufra team view)' : 'Your contribution'}
      back={isOrg ? '/app/contributions' : isAdmin ? '/app/issues' : '/app/giving'}
      subtitle={
        <span className="inline-flex flex-wrap items-center gap-2">
          <ContributionPill status={c.status} partial={partial} />
          <a href={href(isOrg ? `/app/requests/${req.id}` : `/app/r/${req.id}`)} className="text-green hover:underline">
            {req.title}
          </a>
        </span>
      }
    >
      {isNew && isDonor && c.status === 'pending' && <PledgeSent c={c} req={req} />}
      {c.requestChangedSincePledge && ['pending', 'clarification', 'accepted'].includes(c.status) && (
        <div className="mb-5">
          <Callout tone="warning" icon={<RefreshCw className="size-5" aria-hidden />} title={isDonor ? 'The organization updated this request after you pledged' : 'Donor was told about your edit'}>
            Now: {fmtDate(req.date, today)} · {fmtWindow(req.windowStart, req.windowEnd)} · {req.mealsNeeded} meals · {req.dietary.join(', ')}. {isDonor && 'If you can no longer make it, cancel so your meals can be reassigned.'}
          </Callout>
        </div>
      )}

      <Timeline c={c} req={req} />

      <div className={cx('mt-5 rounded-[24px] p-5', step.who === 'you' ? 'bg-amber-soft ring-2 ring-amber' : 'bg-surface ring-1 ring-line')}>
        <p className="t-caption !font-semibold uppercase tracking-wide">{step.who === 'you' ? 'Your next step' : step.who === 'them' ? 'What happens next' : 'Outcome'}</p>
        <h2 className="mt-1 t-h3 text-evergreen">{step.title}</h2>
        <p className="mt-1 t-small text-ink-2">{step.detail}</p>
      </div>

      <div className="mt-5 space-y-5">
        {isDonor && <DonorActions c={c} req={req} />}
        {isOrg && <OrgActions c={c} req={req} />}
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <Details c={c} req={req} isOrg={isOrg || isAdmin} />
        <Activity c={c} donorName={donor.name} orgName={org.name} issues={state.issues.filter((i) => i.contributionId === c.id)} />
      </div>
      <div className="mt-5 rounded-[24px] border border-line bg-surface p-5">
        <p className="t-label">{req.title}</p>
        <p className="mb-3 t-meta">Request progress · {org.name}</p>
        <MealMeter p={progressOf(state, req, today)} />
      </div>
    </AppPage>
  )
}

function PledgeSent({ c, req }: { c: Contribution; req: MealRequest }) {
  const { state } = useStore()
  const org = state.organizations.find((o) => o.id === req.orgId)!
  return (
    <div className="on-dark mb-6 overflow-hidden rounded-[28px] bg-evergreen text-on-dark" role="status">
      <div className="h-1.5 stripe" aria-hidden />
      <div className="flex items-start gap-4 p-5 sm:p-6">
        <span className="grid size-14 shrink-0 animate-pop place-items-center rounded-full bg-amber text-ink" aria-hidden>
          <PartyPopper className="size-7" />
        </span>
        <div>
          <h2 className="t-h2">Pledge sent. JazakAllah khair!</h2>
          <p className="mt-1 t-small text-on-dark-2">
            {org.name} will review your {fmtNum(c.quantity)} {unitFor(req.mealType, c.quantity)}. When they accept, your handover code and the drop-off details appear on this page.
          </p>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ Timeline */
function Timeline({ c, req }: { c: Contribution; req: MealRequest }) {
  const { state } = useStore()
  const today = todayIso()
  const task = state.tasks.find((t) => t.contributionId === c.id && t.status !== 'cancelled')
  const at = (s: string) => c.history.find((h) => h.kind === 'status' && h.status === s)?.at
  const terminal = ['declined', 'cancelled', 'not_received'].includes(c.status)
  const reached = { pending: 0, clarification: 0, accepted: 2, completed: 4, declined: 1, cancelled: c.history.some((h) => h.status === 'accepted') ? 2 : 1, not_received: 3 }[c.status]
  const steps: { t: string; short?: string; d: string; when?: string }[] = [
    { t: 'Pledged', d: `${fmtNum(c.quantity)} ${unitFor(req.mealType, c.quantity)}`, when: c.createdAt },
    {
      t: c.status === 'clarification' ? 'Question asked' : 'Accepted',
      d: c.status === 'clarification' ? 'Waiting for the donor’s reply' : at('accepted') ? 'Handover code issued' : 'Pending review',
      when: at('accepted') ?? at('clarification'),
    },
    {
      t: 'Handover scheduled',
      short: 'Handover',
      d: `${fmtDate(req.date, today, { short: true })} ${fmtTime(c.arrivalTime)} · ${c.handover === 'Organization collects' ? (task?.volunteerId ? 'Volunteer collects' : 'They collect') : 'Drop-off'}`,
    },
    { t: 'Received', d: c.status === 'completed' ? `${fmtNum(c.receivedQuantity ?? c.quantity)} of ${fmtNum(c.quantity)} confirmed` : 'Confirmed with code', when: at('completed') },
    { t: 'Counted as impact', short: 'Counted', d: c.status === 'completed' ? 'Added to delivered meals' : 'After confirmation' },
  ]
  const branch = terminal ? { declined: 'Declined', cancelled: 'Cancelled', not_received: 'Not received' }[c.status as 'declined'] : null
  return (
    <>
    <ol className="grid grid-cols-5 gap-1.5" aria-label="Contribution progress">
      {steps.map((s, i) => {
        const done = !terminal ? i <= reached : i < reached
        const current = !terminal && i === reached
        const isBranch = terminal && i === reached
        return (
          <li key={s.t} aria-current={current ? 'step' : undefined} className="min-w-0">
            <span className={cx('block h-2 rounded-full transition-colors duration-500', isBranch ? 'bg-danger' : done ? 'bg-green' : 'bg-sunken')} />
            <span className={cx('mt-2 hidden items-center gap-1 text-[13px] font-semibold leading-tight sm:flex', isBranch ? 'text-danger' : done ? 'text-evergreen' : 'text-ink-3')}>
              {isBranch ? <X className="size-3.5 shrink-0" aria-hidden /> : done ? <Check className="size-3.5 shrink-0" aria-hidden /> : null}
              <span className="truncate">{isBranch ? branch : <><span className="sm:hidden">{s.short ?? s.t}</span><span className="hidden sm:inline">{s.t}</span></>}</span>
            </span>
            <span className="mt-0.5 hidden t-caption sm:block">{isBranch ? '' : s.d}</span>
            <span className="sr-only">{isBranch ? ' — stopped here' : done ? ' — done' : ' — not yet'}</span>
          </li>
        )
      })}
    </ol>
    <p className={cx('mt-2 t-label sm:hidden', terminal ? 'text-danger' : 'text-evergreen')} aria-hidden>
      {terminal ? branch : `Step ${Math.min(reached + 1, 5)} of 5 · ${steps[Math.min(reached, 4)].t}`}
    </p>
    </>
  )
}

/* ------------------------------------------------------------------ Donor actions */
function DonorActions({ c, req }: { c: Contribution; req: MealRequest }) {
  const { state, session } = { ...useStore(), ...useSession() }
  const today = todayIso()
  const [sheet, setSheet] = useState<SheetKind>(null)
  const question = [...c.history].reverse().find((h) => h.status === 'clarification' && h.note)?.note
  const showCoord = canSeeCoordination(state, req, 'donor', session!.actorId)
  const task = state.tasks.find((t) => t.contributionId === c.id && t.status !== 'cancelled')
  const openIssue = state.issues.find((i) => i.contributionId === c.id && i.raisedBy === 'donor' && !i.resolved)
  return (
    <>
      {c.status === 'clarification' && (
        <ReplyBox
          title={`${state.organizations.find((o) => o.id === req.orgId)!.name} asked`}
          quote={question}
          action="reply"
          c={c}
          label="Your reply"
          cta="Send reply"
          success="Reply sent. The organization will review again."
        />
      )}
      {c.status === 'accepted' && (
        <div className="overflow-hidden rounded-[24px] border border-green/25 bg-surface">
          <div className="grid gap-5 bg-green-soft p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
            <div className="rounded-2xl bg-surface px-6 py-4 text-center ring-1 ring-green/20">
              <p className="t-caption !font-semibold uppercase tracking-wider">Handover code</p>
              <p className="font-mono text-[2.6rem] font-bold tracking-[0.3em] text-evergreen" aria-label={`Handover code ${c.handoverCode?.split('').join(' ')}`}>
                {c.handoverCode}
              </p>
            </div>
            <div>
              <h2 className="t-h3 text-evergreen">
                {c.handover === 'Organization collects' ? (task?.volunteerId ? 'A volunteer will collect' : 'They’ll collect from you') : 'Drop off'} · {fmtDate(req.date, today, { short: true })} at {fmtTime(c.arrivalTime)}
              </h2>
              <p className="mt-1 t-small text-ink-2">Show this code at handover{task?.volunteerId ? ' to the volunteer' : ''}. The organization enters it to confirm your food arrived.</p>
            </div>
          </div>
          {showCoord && (
            <div className="border-t border-green/20 p-5">
              <h3 className="flex items-center gap-2 t-label">
                <Lock className="size-4 text-green" aria-hidden /> Private handover instructions
              </h3>
              <p className="mt-1.5 text-ink">{req.coordination}</p>
            </div>
          )}
        </div>
      )}
      {['pending', 'clarification', 'accepted'].includes(c.status) && (
        <div className="flex flex-wrap gap-2">
          {canDo(c, 'reschedule', 'donor') && (
            <Button variant="secondary" onClick={() => setSheet('reschedule')}>
              <Clock className="size-4.5" aria-hidden /> Running late / change time
            </Button>
          )}
          <Button variant="secondary" onClick={() => setSheet('message')}>
            <MessageSquare className="size-4.5" aria-hidden /> Message organization
          </Button>
          <Button variant="danger" onClick={() => setSheet('cancel')}>
            <Ban className="size-4.5" aria-hidden /> I can’t make this
          </Button>
        </div>
      )}
      {(c.status === 'not_received' || (c.status === 'accepted' && req.date < today)) &&
        (openIssue ? (
          <Callout tone="info" title="Problem reported — the Sufra team is checking">
            “{openIssue.note}” · reported {fmtAgo(openIssue.at)}
          </Callout>
        ) : (
          <Button variant="secondary" onClick={() => setSheet('issue')}>
            <Flag className="size-4.5" aria-hidden /> I delivered — report a problem
          </Button>
        ))}

      <NoteSheet open={sheet === 'cancel'} onClose={() => setSheet(null)} c={c} action="cancel" title="Cancel your contribution?" label="Let the organization know why" optional={c.status !== 'accepted'} cta="Cancel contribution" danger success="Contribution cancelled. Your meals went back to the request." intro={c.status === 'accepted' ? 'They’ve already planned around your food, so a short reason helps them find a replacement quickly.' : 'Your meals will be released back to the request immediately.'} />
      <NoteSheet open={sheet === 'message'} onClose={() => setSheet(null)} c={c} action="message" title="Message the organization" label="Message" cta="Send message" success="Message sent." />
      <RescheduleSheet open={sheet === 'reschedule'} onClose={() => setSheet(null)} c={c} req={req} />
      <IssueSheet open={sheet === 'issue'} onClose={() => setSheet(null)} c={c} role="donor" />
    </>
  )
}

/* ------------------------------------------------------------------ Organization actions */
function OrgActions({ c, req }: { c: Contribution; req: MealRequest }) {
  const { state } = useStore()
  const today = todayIso()
  const [sheet, setSheet] = useState<SheetKind>(null)
  const m = useMutation()
  const [code, setCode] = useState('')
  const [partial, setPartial] = useState(false)
  const [received, setReceived] = useState(String(c.quantity))
  const [note, setNote] = useState('')
  const task = state.tasks.find((t) => t.contributionId === c.id && t.status !== 'cancelled')
  const donor = state.donors.find((d) => d.id === c.donorId)!
  const unit = unitFor(req.mealType, c.quantity)
  const locked = c.codeAttempts >= MAX_CODE_ATTEMPTS

  return (
    <>
      {(c.status === 'pending' || c.status === 'clarification') && (
        <div className="rounded-[24px] border border-line bg-surface p-5">
          <h2 className="t-h3 text-evergreen">Your decision</h2>
          {!c.meetsRequirements && (
            <div className="mt-3">
              <Callout tone="warning" title="Donor says this differs from your requirements">
                “{c.requirementNote}”
              </Callout>
            </div>
          )}
          <p className="mt-2 t-small text-ink-2">Accepting holds {fmtNum(c.quantity)} {unit} for this request and sends {donor.name} the handover code and your private instructions.</p>
          {m.error && <div className="mt-3"><Callout tone="danger">{m.error}</Callout></div>}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => m.run((s) => ({ state: act(s, c.id, 'accept', 'organization'), result: true }), { success: `Accepted ${c.quantity} ${unit} from ${donor.name}. Handover code sent.` })} loading={m.pending} loadingText="Accepting…">
              <Check className="size-4.5" aria-hidden /> Accept
            </Button>
            {c.status === 'pending' && (
              <Button variant="secondary" onClick={() => setSheet('clarify')} disabled={m.pending}>
                <MessageCircleQuestion className="size-4.5" aria-hidden /> Ask a question
              </Button>
            )}
            <Button variant="danger" onClick={() => setSheet('decline')} disabled={m.pending}>
              <X className="size-4.5" aria-hidden /> Decline
            </Button>
          </div>
        </div>
      )}

      {c.status === 'accepted' && (
        <div className="rounded-[24px] border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 t-h3 text-evergreen">
            <KeyRound className="size-5" aria-hidden /> Confirm what arrived
          </h2>
          <p className="mt-1 t-small text-ink-2">Ask for the 4-digit code on the donor’s (or volunteer’s) Sufra screen. Only confirmed meals count as delivered.</p>
          {req.date < today && (
            <div className="mt-3">
              <Callout tone="warning" title="The handover window has passed">
                Confirm now if the food came, record a partial amount, or mark it not received so the numbers stay accurate.
              </Callout>
            </div>
          )}
          <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              m.run((s) => ({ state: act(s, c.id, 'complete', 'organization', { code, receivedQuantity: partial ? Number(received) : c.quantity, note }), result: true }), {
                success: partial ? `${received} of ${c.quantity} recorded as received.` : `${c.quantity} ${unit} confirmed as received. Impact updated.`,
              })
            }}
          >
            <Field label="Donor’s handover code" error={m.error ?? undefined} hint={c.codeAttempts > 0 && !locked ? `${MAX_CODE_ATTEMPTS - c.codeAttempts} attempts left` : undefined}>
              {(a) => (
                <input
                  {...a}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={4}
                  disabled={locked}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/\D/g, ''))
                    m.setError(null)
                  }}
                  className={cx(inputCls, 'h-16 max-w-48 text-center font-mono text-3xl tracking-[0.45em]')}
                  placeholder="••••"
                />
              )}
            </Field>
            <label className="flex min-h-11 items-center gap-3 t-small font-medium">
              <input type="checkbox" checked={partial} onChange={(e) => setPartial(e.target.checked)} className="size-5 accent-[#1F5D4E]" />
              Fewer than {c.quantity} {unit} arrived
            </label>
            {partial && (
              <div className="grid animate-rise gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
                <Field label="Meals received">
                  {(a) => <input {...a} type="number" inputMode="numeric" min={1} max={c.quantity} value={received} onChange={(e) => setReceived(e.target.value)} className={inputCls} />}
                </Field>
                <Field label="What happened?" hint="Shared with the donor.">
                  {(a) => <input {...a} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} placeholder="e.g. 10 boxes crushed in transit" />}
                </Field>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="lg" loading={m.pending} loadingText="Confirming…" disabled={locked}>
                <Check className="size-5" aria-hidden /> {partial ? 'Record partial receipt' : 'Mark as received'}
              </Button>
              <Button type="button" variant="danger" onClick={() => setSheet('not-received')} disabled={m.pending}>
                <CircleSlash className="size-4.5" aria-hidden /> Food didn’t arrive
              </Button>
            </div>
            {locked && (
              <Callout tone="danger" title="Confirmation locked after 5 incorrect codes" action={<Button size="sm" variant="secondary" onClick={() => setSheet('issue')}><Flag className="size-4" aria-hidden /> Report a problem</Button>}>
                The Sufra team can verify the handover with you and the donor.
              </Callout>
            )}
          </form>
          <p className="mt-4 flex items-center gap-1.5 rounded-xl bg-amber-soft px-3 py-2 t-caption !text-amber-ink">
            <Lightbulb className="size-3.5 shrink-0" aria-hidden /> Demo shortcut: the donor’s code is <b className="font-mono">{c.handoverCode}</b>. In real use only the donor sees it.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
            {c.handover === 'Organization collects' && !task && (
              <Button variant="secondary" onClick={() => setSheet('volunteer')}>
                <Bike className="size-4.5" aria-hidden /> Request a volunteer
              </Button>
            )}
            {task && (
              <LinkButton variant="secondary" href={href('/app/distribution')}>
                <Bike className="size-4.5" aria-hidden /> Volunteer: {task.status.replace('_', ' ')}
              </LinkButton>
            )}
            <Button variant="quiet" onClick={() => setSheet('message')}>
              <MessageSquare className="size-4.5" aria-hidden /> Message donor
            </Button>
            <Button variant="quiet" onClick={() => setSheet('cancel')}>
              <Ban className="size-4.5" aria-hidden /> Cancel this contribution
            </Button>
          </div>
        </div>
      )}

      <NoteSheet open={sheet === 'clarify'} onClose={() => setSheet(null)} c={c} action="clarify" title={`Ask ${donor.name} a question`} label="Your question" placeholder="e.g. Is the daal made without meat stock?" cta="Send question" success="Question sent. The pledge stays held while you wait." />
      <NoteSheet open={sheet === 'decline'} onClose={() => setSheet(null)} c={c} action="decline" title="Decline this pledge" label="Reason (shared with the donor)" placeholder="e.g. We need individually packed boxes for this event." cta="Decline pledge" danger success="Declined. Those meals are open for other donors again." intro="Be kind and specific — the donor may be able to give elsewhere." />
      <NoteSheet open={sheet === 'not-received'} onClose={() => setSheet(null)} c={c} action="not-received" title="Food didn’t arrive?" label="What happened?" placeholder="e.g. Nothing arrived by 6:15 PM and the donor didn’t answer." cta="Mark as not received" danger success="Marked as not received. Not counted, and the meals reopened." intro="These meals won’t count as delivered and will return to the request. The donor can dispute this with the Sufra team." />
      <NoteSheet open={sheet === 'cancel'} onClose={() => setSheet(null)} c={c} action="cancel" title="Cancel this contribution" label="Reason (shared with the donor)" cta="Cancel contribution" danger success="Contribution cancelled." />
      <NoteSheet open={sheet === 'message'} onClose={() => setSheet(null)} c={c} action="message" title={`Message ${donor.name}`} label="Message" cta="Send message" success="Message sent." />
      <VolunteerSheet open={sheet === 'volunteer'} onClose={() => setSheet(null)} c={c} orgId={req.orgId} />
      <IssueSheet open={sheet === 'issue'} onClose={() => setSheet(null)} c={c} role="organization" />
    </>
  )
}

/* ------------------------------------------------------------------ Sheets */
function NoteSheet({
  open,
  onClose,
  c,
  action,
  title,
  label,
  cta,
  success,
  danger,
  optional,
  placeholder,
  intro,
}: {
  open: boolean
  onClose: () => void
  c: Contribution
  action: ContributionAction
  title: string
  label: string
  cta: string
  success: string
  danger?: boolean
  optional?: boolean
  placeholder?: string
  intro?: string
}) {
  const { session } = useSession()
  const [note, setNote] = useState('')
  const m = useMutation()
  const submit = async () => {
    const ok = await m.run((s) => ({ state: act(s, c.id, action, session!.role, { note }), result: true }), { success })
    if (ok) {
      setNote('')
      onClose()
    }
  }
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <div className="flex gap-2">
          <Button variant="quiet" onClick={onClose}>
            Back
          </Button>
          <Button className="flex-1" variant={danger ? 'danger' : 'primary'} onClick={submit} loading={m.pending}>
            {danger ? <Ban className="size-4.5" aria-hidden /> : <Send className="size-4.5" aria-hidden />} {cta}
          </Button>
        </div>
      }
    >
      {intro && <p className="mb-4 t-small text-ink-2">{intro}</p>}
      <Field label={label} optional={optional} error={m.error ?? undefined}>
        {(a) => <textarea {...a} data-autofocus="true" rows={3} value={note} placeholder={placeholder} onChange={(e) => setNote(e.target.value)} className={inputCls} />}
      </Field>
    </Sheet>
  )
}

function RescheduleSheet({ open, onClose, c, req }: { open: boolean; onClose: () => void; c: Contribution; req: MealRequest }) {
  const [time, setTime] = useState(c.arrivalTime)
  const [note, setNote] = useState('')
  const m = useMutation()
  const outside = time < req.windowStart || time > req.windowEnd
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Change your handover time"
      footer={
        <Button className="w-full" loading={m.pending} onClick={async () => (await m.run((s) => ({ state: act(s, c.id, 'reschedule', 'donor', { arrivalTime: time, note }), result: true }), { success: 'New time sent to the organization.' })) && onClose()}>
          <Clock className="size-4.5" aria-hidden /> Update time
        </Button>
      }
    >
      <p className="mb-4 t-small text-ink-2">
        Their window is {fmtWindow(req.windowStart, req.windowEnd)}. Updating early helps them plan iftar.
      </p>
      <div className="grid gap-4">
        <Field label="New handover time">{(a) => <input {...a} type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputCls} />}</Field>
        {outside && <Callout tone="warning" title="That’s outside their window">They may not be able to receive it after maghrib. Add a note so they can decide.</Callout>}
        <Field label="Note" optional={!outside} error={m.error ?? undefined}>
          {(a) => <input {...a} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} placeholder="e.g. Stuck in traffic on Kashmir Highway" />}
        </Field>
      </div>
    </Sheet>
  )
}

function IssueSheet({ open, onClose, c, role }: { open: boolean; onClose: () => void; c: Contribution; role: 'donor' | 'organization' }) {
  const kinds: Issue['kind'][] = role === 'donor' ? ['Delivered but not confirmed', 'No-show', 'Other'] : ['Food not received', 'Food quality concern', 'No-show', 'Other']
  const [kind, setKind] = useState<Issue['kind']>(kinds[0])
  const [note, setNote] = useState('')
  const m = useMutation()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Report a problem to the Sufra team"
      footer={
        <Button className="w-full" loading={m.pending} onClick={async () => (await m.run((s) => ({ state: raiseIssue(s, c.id, role, kind, note), result: true }), { success: 'Reported. The Sufra team will follow up with both sides.' })) && onClose()}>
          <Flag className="size-4.5" aria-hidden /> Send report
        </Button>
      }
    >
      <div className="grid gap-5">
        <ChoiceGroup name="issue-kind" legend="What happened?" options={kinds.map((k) => ({ value: k, label: k }))} value={kind} onChange={(v) => setKind(v as Issue['kind'])} />
        <Field label="Details" hint="Times, who you spoke to. Don’t include anyone’s personal details." error={m.error ?? undefined}>
          {(a) => <textarea {...a} rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />}
        </Field>
      </div>
    </Sheet>
  )
}

function VolunteerSheet({ open, onClose, c, orgId }: { open: boolean; onClose: () => void; c: Contribution; orgId: string }) {
  const { state } = useStore()
  const donor = state.donors.find((d) => d.id === c.donorId)!
  const [text, setText] = useState(`Collect ${c.quantity} meals from ${donor.name}. `)
  const m = useMutation()
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Request a volunteer to collect"
      footer={
        <Button className="w-full" loading={m.pending} onClick={async () => (await m.run((s) => ({ state: createTask(s, c.id, orgId, text), result: true }), { success: 'Collection task posted for volunteers.' })) && onClose()}>
          <Bike className="size-4.5" aria-hidden /> Post task
        </Button>
      }
    >
      <p className="mb-4 t-small text-ink-2">Volunteers see only the general pickup area ({donor.area}) until one accepts. Your instructions are shared with the volunteer who takes the task.</p>
      <Field label="Pickup instructions" error={m.error ?? undefined}>
        {(a) => <textarea {...a} rows={3} value={text} onChange={(e) => setText(e.target.value)} className={inputCls} />}
      </Field>
    </Sheet>
  )
}

function ReplyBox({ title, quote, c, action, label, cta, success }: { title: string; quote?: string; c: Contribution; action: ContributionAction; label: string; cta: string; success: string }) {
  const { session } = useSession()
  const [note, setNote] = useState('')
  const m = useMutation()
  return (
    <div className="rounded-[24px] border border-info/25 bg-info-soft p-5">
      <h2 className="flex items-center gap-2 t-h3 text-evergreen">
        <MessageCircleQuestion className="size-5 text-info" aria-hidden /> {title}:
      </h2>
      {quote && <p className="mt-2 rounded-2xl bg-surface p-3.5 text-ink">“{quote}”</p>}
      <form
        className="mt-4 space-y-3"
        onSubmit={async (e) => {
          e.preventDefault()
          if (await m.run((s) => ({ state: act(s, c.id, action, session!.role, { note }), result: true }), { success })) setNote('')
        }}
      >
        <Field label={label} error={m.error ?? undefined}>
          {(a) => <textarea {...a} rows={2} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />}
        </Field>
        <Button type="submit" loading={m.pending} loadingText="Sending…">
          <Send className="size-4.5" aria-hidden /> {cta}
        </Button>
      </form>
    </div>
  )
}

/* ------------------------------------------------------------------ Details & activity */
function Details({ c, req, isOrg }: { c: Contribution; req: MealRequest; isOrg: boolean }) {
  const { state } = useStore()
  const donor = state.donors.find((d) => d.id === c.donorId)!
  const warnings = safetyWarnings(c, req.mealType)
  const rows: [string, ReactNode][] = [
    ['Food', c.foodDescription],
    ['Allergens', c.allergens.join(', ')],
    ['Requirements', c.meetsRequirements ? 'Meets all requirements' : <span className="text-warning">Differs: {c.requirementNote}</span>],
    ['Cooked → handover', `${fmtTime(c.cookedAt)} → ${fmtTime(c.arrivalTime)}`],
    ['Storage', c.storage],
    ['Handover', c.handover],
  ]
  if (c.preparation) rows.push(['Preparation', c.preparation])
  if (isOrg) rows.push(['Donor', `${donor.name} · ${donor.kind} · ${donor.area}`], ['Donor note', c.donorNote || '—'])
  rows.push(['Food-handling', c.safetyAcknowledged ? 'Committed by donor (not verified by Sufra)' : 'Not confirmed'])
  return (
    <section aria-labelledby="details-h" className="overflow-hidden rounded-[24px] border border-line bg-surface">
      <div className="flex items-center gap-3 border-b border-line p-4">
        <div className="size-12 shrink-0 overflow-hidden rounded-xl">
          <Art kind={ART_FOR_MEAL[req.mealType]} decorative />
        </div>
        <h2 id="details-h" className="t-h3 text-evergreen">
          Contribution details
        </h2>
      </div>
      <dl className="divide-y divide-line">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-0.5 px-5 py-3 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-3">
            <dt className="t-meta">{k}</dt>
            <dd className="t-small text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      {warnings.length > 0 && (
        <div className="border-t border-line p-4">
          {warnings.map((w) => (
            <p key={w.text} className="flex gap-2 t-small text-warning">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {w.text}
            </p>
          ))}
        </div>
      )}
    </section>
  )
}

function Activity({ c, donorName, orgName, issues }: { c: Contribution; donorName: string; orgName: string; issues: Issue[] }) {
  const who = (by: string) => (by === 'donor' ? donorName : by === 'organization' ? orgName : by === 'volunteer' ? 'Volunteer' : 'Sufra team')
  const label = (h: Contribution['history'][number]) => {
    if (h.kind === 'message') return `${who(h.by)} sent a message`
    if (h.kind === 'reschedule') return `${who(h.by)} changed the handover time`
    if (h.kind === 'volunteer') return h.note ?? 'Volunteer update'
    if (h.kind === 'issue') return `${who(h.by)} reported a problem`
    if (h.kind === 'code-failed') return 'Incorrect handover code entered'
    if (h.kind === 'request-changed') return `${orgName} updated the request`
    return {
      pending: h.by === 'donor' && c.history.indexOf(h) === 0 ? `${donorName} pledged ${c.quantity}` : `${donorName} replied`,
      clarification: `${orgName} asked a question`,
      accepted: `${orgName} accepted`,
      declined: `${orgName} declined`,
      cancelled: `${who(h.by)} cancelled`,
      completed: `${orgName} confirmed receipt`,
      not_received: `${orgName} marked it not received`,
    }[h.status]
  }
  return (
    <section aria-labelledby="act-h" className="rounded-[24px] border border-line bg-surface p-5">
      <h2 id="act-h" className="t-h3 text-evergreen">
        Messages & activity
      </h2>
      <ol className="mt-4 space-y-4 border-s-2 border-line ps-5">
        {c.history.map((h, i) => (
          <li key={i} className="relative">
            <span className={cx('absolute -start-[27px] top-1.5 size-3 rounded-full ring-4 ring-surface', h.kind === 'code-failed' || h.status === 'declined' || h.status === 'not_received' ? 'bg-danger' : h.kind === 'message' ? 'bg-info' : 'bg-green')} aria-hidden />
            <p className="t-small">
              <b className="font-semibold">{label(h)}</b> <span className="t-caption">· {fmtAgo(h.at)}</span>
            </p>
            {h.note && h.kind !== 'volunteer' && (
              <p className={cx('mt-1.5 rounded-2xl px-3.5 py-2.5 t-small', h.by === 'donor' ? 'bg-amber-soft' : 'bg-sunken')}>
                {h.kind === 'message' || h.status === 'clarification' || h.kind === 'status' ? '“' : ''}
                {h.note}
                {h.kind === 'message' || h.status === 'clarification' || h.kind === 'status' ? '”' : ''}
              </p>
            )}
          </li>
        ))}
      </ol>
      {issues.length > 0 && (
        <div className="mt-5 space-y-2 border-t border-line pt-4">
          {issues.map((i) => (
            <div key={i.id} className="flex items-start gap-2 t-small">
              <Badge tone={i.resolved ? 'success' : 'warning'}>{i.resolved ? 'Resolved' : 'Open issue'}</Badge>
              <span className="text-ink-2">
                {i.kind}: “{i.note}” {i.resolution && <b className="text-ink">— {i.resolution}</b>}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
