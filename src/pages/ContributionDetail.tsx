import { useState } from 'react'
import { ArrowLeft, Check, X, MessageCircleQuestion, KeyRound, PartyPopper, Lock, Ban, CircleCheck, Clock3, Send, Lightbulb } from 'lucide-react'
import { useStore } from '../lib/store.tsx'
import { canSeeCoordination, DomainError, exceedsTwoHours, progressOf, transition } from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { fmtAgo, fmtDate, fmtNum, fmtTime } from '../lib/format.ts'
import { href } from '../lib/router.tsx'
import type { AppState, ContributionStatus } from '../lib/types.ts'
import { Button, Callout, Card, ContributionBadge, CONTRIBUTION_LABEL, Field, LinkButton, MealMeter, PageHeader, cx, inputCls } from '../components/ui.tsx'
import NotFound from './NotFound.tsx'

export default function ContributionDetail({ id, isNew }: { id: string; isNew?: boolean }) {
  const { state, session, update, toast } = useStore()
  const [note, setNote] = useState('')
  const [code, setCode] = useState('')
  const [panel, setPanel] = useState<null | 'clarify' | 'decline' | 'cancel'>(null)
  const [err, setErr] = useState<string | null>(null)

  const c = state.contributions.find((x) => x.id === id)
  if (!c) return <NotFound what="contribution" />
  const req = state.requests.find((r) => r.id === c.requestId)!
  const org = state.organizations.find((o) => o.id === req.orgId)!
  const donor = state.donors.find((d) => d.id === c.donorId)!
  const today = todayIso()
  const isOrg = session?.role === 'organization' && session.actorId === org.id
  const isDonor = session?.role === 'donor' && session.actorId === donor.id
  const unit = req.mealType === 'Dates & water' ? 'packs' : 'meals'

  if (!isOrg && !isDonor) {
    return (
      <div className="mx-auto max-w-xl">
        <Callout tone="info" title="This contribution is private">
          Only the donor ({donor.name}) and the receiving organization ({org.name}) can see it. Switch demo account to view it.
        </Callout>
        <LinkButton href={href('/demo')} className="mt-4">
          Switch account
        </LinkButton>
      </div>
    )
  }

  const act = (action: Parameters<typeof transition>[2], success: string, opts: { note?: string; code?: string } = {}) => {
    try {
      const next: AppState = transition(state, c.id, action, session!.role, opts)
      update(() => next)
      toast(success)
      setPanel(null)
      setNote('')
      setErr(null)
    } catch (e) {
      if (e instanceof DomainError) setErr(e.message)
      else throw e
    }
  }

  const p = progressOf(state, req)
  const last = c.history[c.history.length - 1]
  const question = [...c.history].reverse().find((h) => h.status === 'clarification')?.note

  return (
    <div className="mx-auto max-w-3xl">
      <a href={href(isOrg ? `/r/${req.id}` : '/donor')} className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-green hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> {isOrg ? 'Back to request' : 'My giving'}
      </a>

      {isNew && isDonor && c.status === 'pending' && (
        <div className="animate-rise mb-6 overflow-hidden rounded-2xl bg-evergreen text-cream">
          <div className="sufra-stripe" aria-hidden />
          <div className="flex items-start gap-4 p-5">
            <PartyPopper className="mt-1 size-7 shrink-0 text-amber" aria-hidden />
            <div>
              <h2 className="text-2xl font-semibold text-cream">Pledge sent. JazakAllah khair!</h2>
              <p className="mt-1 text-cream/85">
                {org.name} will review your {fmtNum(c.quantity)} {unit}. Once they accept, this page will show your handover code and the drop-off details.
              </p>
            </div>
          </div>
        </div>
      )}

      <PageHeader eyebrow={isOrg ? 'Incoming contribution' : 'Your contribution'} title={`${fmtNum(c.quantity)} ${unit} · ${isOrg ? donor.name : org.name}`}>
        <span className="inline-flex flex-wrap items-center gap-2">
          <ContributionBadge status={c.status} />
          <span>{CONTRIBUTION_LABEL[c.status].help}</span>
        </span>
      </PageHeader>

      <Stepper status={c.status} />

      {/* ACTION PANEL */}
      <div className="my-6 space-y-4">
        {err && !(isOrg && c.status === 'accepted') && <Callout tone="danger">{err}</Callout>}

        {/* Organization actions */}
        {isOrg && (c.status === 'pending' || c.status === 'clarification') && (
          <Card className="p-5">
            <h2 className="text-xl font-semibold">Review this contribution</h2>
            <p className="mt-1 text-sm text-muted">
              {c.status === 'clarification' ? 'You asked a question and are waiting for the donor’s reply. You can still decide now.' : `Accepting adds ${fmtNum(c.quantity)} ${unit} to your confirmed total and sends the donor the handover details.`}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={() => act('accept', `Accepted ${c.quantity} ${unit} from ${donor.name}. Handover code sent to the donor.`)}>
                <Check className="size-4.5" aria-hidden /> Accept
              </Button>
              {c.status === 'pending' && (
                <Button variant="outline" onClick={() => setPanel(panel === 'clarify' ? null : 'clarify')} aria-expanded={panel === 'clarify'}>
                  <MessageCircleQuestion className="size-4.5" aria-hidden /> Ask a question
                </Button>
              )}
              <Button variant="danger" onClick={() => setPanel(panel === 'decline' ? null : 'decline')} aria-expanded={panel === 'decline'}>
                <X className="size-4.5" aria-hidden /> Decline
              </Button>
            </div>
            {panel === 'clarify' && (
              <NotePanel label="Your question for the donor" placeholder="e.g. Is the daal made without meat stock?" value={note} onChange={setNote} cta="Send question" onSubmit={() => act('clarify', 'Question sent to the donor.', { note })} />
            )}
            {panel === 'decline' && (
              <NotePanel label="Reason (shared with the donor)" optional placeholder="e.g. We can’t take hot food in bulk this day." value={note} onChange={setNote} cta="Decline contribution" danger onSubmit={() => act('decline', 'Contribution declined. Those meals are open for other donors again.', { note })} />
            )}
          </Card>
        )}

        {isOrg && c.status === 'accepted' && (
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <KeyRound className="size-5 text-green" aria-hidden /> Confirm the food arrived
            </h2>
            <p className="mt-1 text-sm text-muted">
              At handover, ask the donor for the 4-digit code on their Sufra page. Only meals confirmed this way count as delivered.
            </p>
            <form
              className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
              onSubmit={(e) => {
                e.preventDefault()
                act('complete', `${c.quantity} ${unit} confirmed as delivered. Impact updated.`, { code })
              }}
            >
              <div className="flex-1">
                <Field label="Donor’s handover code" error={err ?? undefined}>
                  {(a) => (
                    <input {...a} inputMode="numeric" autoComplete="off" maxLength={4} value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setErr(null) }} className={cx(inputCls, 'max-w-40 text-center font-mono text-2xl tracking-[0.4em]')} placeholder="••••" />
                  )}
                </Field>
              </div>
              <Button type="submit" className="min-h-12">
                <CircleCheck className="size-4.5" aria-hidden /> Mark as received
              </Button>
            </form>
            <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-amber-tint px-3 py-2 text-xs text-amber-ink">
              <Lightbulb className="size-3.5 shrink-0" aria-hidden /> Demo shortcut: the donor’s code is <strong className="font-mono">{c.handoverCode}</strong>. In real use only the donor would see it.
            </p>
            <div className="mt-4 border-t border-line pt-4">
              <Button variant="ghost" onClick={() => setPanel(panel === 'cancel' ? null : 'cancel')} aria-expanded={panel === 'cancel'}>
                <Ban className="size-4" aria-hidden /> Food didn’t arrive / cancel
              </Button>
              {panel === 'cancel' && (
                <NotePanel label="What happened? (shared with the donor)" optional value={note} onChange={setNote} cta="Cancel contribution" danger onSubmit={() => act('cancel', 'Contribution cancelled. Those meals are open again.', { note })} />
              )}
            </div>
          </Card>
        )}

        {/* Donor actions */}
        {isDonor && c.status === 'clarification' && (
          <Card className="border-info/30 p-5">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <MessageCircleQuestion className="size-5 text-info" aria-hidden /> {org.name} asked:
            </h2>
            <p className="mt-2 rounded-xl bg-info-tint p-3.5 text-ink">“{question}”</p>
            <NotePanel label="Your reply" value={note} onChange={setNote} cta="Send reply" onSubmit={() => act('reply', 'Reply sent. The organization will review again.', { note })} />
          </Card>
        )}

        {isDonor && c.status === 'accepted' && (
          <Card className="overflow-hidden">
            <div className="grid gap-5 bg-green-tint p-5 sm:grid-cols-[auto_1fr] sm:items-center">
              <div className="rounded-2xl bg-paper px-6 py-4 text-center ring-1 ring-green/20">
                <p className="text-xs font-semibold tracking-wider text-muted uppercase">Handover code</p>
                <p className="font-mono text-4xl font-bold tracking-[0.3em] text-evergreen" aria-label={`Handover code ${c.handoverCode?.split('').join(' ')}`}>
                  {c.handoverCode}
                </p>
              </div>
              <div>
                <h2 className="text-xl font-semibold">Accepted. Please hand over on {fmtDate(req.date, today)} at {fmtTime(c.arrivalTime)}</h2>
                <p className="mt-1 text-sm text-ink/80">Show this code at handover. The organization enters it to confirm your food was received.</p>
              </div>
            </div>
            {canSeeCoordination(state, req, 'donor', donor.id) && (
              <div className="border-t border-line p-5">
                <h3 className="flex items-center gap-2 font-sans text-sm font-semibold">
                  <Lock className="size-4 text-green" aria-hidden /> Handover details (only shared with accepted donors)
                </h3>
                <p className="mt-2 text-ink">{req.coordination}</p>
                <p className="mt-1 text-sm text-muted">General area: {req.area}</p>
              </div>
            )}
          </Card>
        )}

        {isDonor && (c.status === 'pending' || c.status === 'clarification' || c.status === 'accepted') && (
          <div>
            <Button variant="ghost" onClick={() => setPanel(panel === 'cancel' ? null : 'cancel')} aria-expanded={panel === 'cancel'}>
              <Ban className="size-4" aria-hidden /> I can’t make this anymore
            </Button>
            {panel === 'cancel' && (
              <NotePanel label="Let the organization know why" optional value={note} onChange={setNote} cta="Cancel my contribution" danger onSubmit={() => act('cancel', 'Contribution cancelled. The organization has been told.', { note })} />
            )}
          </div>
        )}

        {c.status === 'completed' && (
          <Callout tone="green" title={isDonor ? 'Received. Your meals reached the table.' : 'Delivery confirmed'}>
            {org.name} confirmed receipt {fmtAgo(last.at)}. These {fmtNum(c.quantity)} {unit} now count toward verified impact.
          </Callout>
        )}
        {c.status === 'declined' && (
          <Callout tone="danger" title="Declined">
            {last.note ? `“${last.note}”` : 'No reason was given.'}{' '}
            {isDonor && <a className="font-semibold text-green underline" href={href('/explore')}>Find another need</a>}
          </Callout>
        )}
        {c.status === 'cancelled' && <Callout tone="info" title="Cancelled">{last.note ? `“${last.note}”` : 'This contribution was withdrawn.'}</Callout>}
      </div>

      {/* DETAILS */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-lg font-semibold">Contribution details</h2>
          <dl className="mt-3 space-y-3 text-sm">
            <Row k="Food" v={c.foodDescription} />
            <Row k="Preparation & storage" v={c.preparation} />
            <Row k="Cooked at → handover" v={`${fmtTime(c.cookedAt)} → ${fmtTime(c.arrivalTime)}${exceedsTwoHours(c.cookedAt, c.arrivalTime) ? ' (over 2 hrs, keep hot or chilled)' : ''}`} />
            <Row k="Handover" v={`${c.handover} · ${fmtDate(req.date, today)}`} />
            {c.donorPhoneNote && <Row k="Donor note" v={c.donorPhoneNote} />}
            <Row k="Food-handling commitments" v={c.safetyAcknowledged ? 'Confirmed by donor (not verified by Sufra)' : 'Not confirmed'} />
          </dl>
        </Card>
        <Card className="p-5">
          <h2 className="text-lg font-semibold">
            <a href={href(`/r/${req.id}`)} className="hover:underline">{req.title}</a>
          </h2>
          <p className="text-sm text-muted">{org.name} · {req.area}</p>
          <div className="mt-4">
            <MealMeter p={p} />
          </div>
        </Card>
      </div>

      <Card className="mt-4 p-5">
        <h2 className="text-lg font-semibold">Activity</h2>
        <ol className="mt-4 space-y-4 border-l-2 border-line pl-5">
          {c.history.map((h, i) => (
            <li key={i} className="relative">
              <span className="absolute top-1 -left-[27px] size-3 rounded-full bg-green ring-4 ring-paper" aria-hidden />
              <p className="text-sm">
                <span className="font-semibold">{eventLabel(h.status, h.by, donor.name, org.name)}</span>{' '}
                <span className="text-muted">· {fmtAgo(h.at)}</span>
              </p>
              {h.note && <p className="mt-1 rounded-lg bg-cream-200/60 px-3 py-2 text-sm">“{h.note}”</p>}
            </li>
          ))}
        </ol>
      </Card>
    </div>
  )
}

function eventLabel(s: ContributionStatus, by: string, donor: string, org: string) {
  const who = by === 'donor' ? donor : org
  return {
    pending: by === 'donor' ? `${donor} pledged` : 'Pledged',
    clarification: `${org} asked a question`,
    accepted: `${org} accepted`,
    declined: `${org} declined`,
    cancelled: `${who} cancelled`,
    completed: `${org} confirmed receipt`,
  }[s]
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-muted">{k}</dt>
      <dd className="font-medium">{v}</dd>
    </div>
  )
}

function Stepper({ status }: { status: ContributionStatus }) {
  const stopped = status === 'declined' || status === 'cancelled'
  const idx = { pending: 0, clarification: 0, accepted: 1, completed: 2, declined: 0, cancelled: 0 }[status]
  const steps = [
    { t: 'Pledged', icon: Clock3 },
    { t: 'Accepted', icon: Check },
    { t: 'Delivered', icon: CircleCheck },
  ]
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Contribution progress">
      {steps.map((s, i) => {
        const reached = !stopped && i <= idx
        const current = !stopped && i === idx
        return (
          <li key={s.t} aria-current={current ? 'step' : undefined} className={cx('rounded-xl border p-3 text-center text-sm font-semibold', reached ? 'border-green/40 bg-green-tint text-green' : 'border-line bg-paper text-muted', stopped && 'opacity-60')}>
            <s.icon className="mx-auto mb-1 size-5" aria-hidden />
            {s.t}
            <span className="sr-only">{reached ? (current ? ' — current status' : ' — done') : ' — not yet'}</span>
          </li>
        )
      })}
    </ol>
  )
}

function NotePanel({ label, value, onChange, onSubmit, cta, danger, optional, placeholder }: { label: string; value: string; onChange: (v: string) => void; onSubmit: () => void; cta: string; danger?: boolean; optional?: boolean; placeholder?: string }) {
  return (
    <form
      className="animate-rise mt-4 space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <Field label={label} optional={optional}>
        {(a) => <textarea {...a} rows={2} autoFocus value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={inputCls} />}
      </Field>
      <Button type="submit" variant={danger ? 'danger' : 'primary'}>
        <Send className="size-4" aria-hidden /> {cta}
      </Button>
    </form>
  )
}
