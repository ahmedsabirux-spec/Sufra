import { useState } from 'react'
import { ArrowRight, Bike, Check, CircleDashed, Clock, X } from 'lucide-react'
import { useStore, useSession, useMutation } from '../lib/store.tsx'
import { href } from '../lib/router.tsx'
import { fmtAgo } from '../lib/format.ts'
import { applyToOrg, decideMembership, setAvailability, AVAILABILITY_DAYS, AVAILABILITY_SLOTS } from '../lib/accounts.ts'
import type { Volunteer } from '../lib/types.ts'
import { AppPage } from './AppShell.tsx'
import { Avatar, Badge, Button, Callout, ChoiceGroup, EmptyState, Field, LinkButton, SectionHead, Sheet, inputCls } from '../components/ui.tsx'

/** Organization: review volunteer applications and see the roster. */
export function OrgVolunteers() {
  const { state, session } = useStore()
  const orgId = session!.actorId
  const org = state.organizations.find((o) => o.id === orgId)!
  const status = (v: Volunteer) => v.memberships?.find((m) => m.orgId === orgId)
  const pending = state.volunteers.filter((v) => status(v)?.status === 'pending')
  const roster = state.volunteers.filter((v) => status(v)?.status === 'approved')
  const done = (vid: string) => state.tasks.filter((t) => t.orgId === orgId && t.volunteerId === vid && t.status === 'dropped_off').length
  const [decline, setDecline] = useState<Volunteer | null>(null)
  const [note, setNote] = useState('')
  const m = useMutation()
  const approve = (v: Volunteer) => m.run((s) => ({ state: decideMembership(s, orgId, v.id, 'approved'), result: true }), { success: `${v.name} can now take your collection tasks.` })

  return (
    <AppPage
      title="Volunteers"
      subtitle={`People who collect and deliver for ${org.name}. Approve only volunteers you can vouch for.`}
      wide
      actions={
        <LinkButton href={href('/app/distribution')} variant="secondary">
          Collections schedule <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
        </LinkButton>
      }
    >
      <SectionHead title={`Applications (${pending.length})`}>New volunteers can’t see your tasks until you approve them.</SectionHead>
      {pending.length ? (
        <div className="stagger grid gap-3 md:grid-cols-2">
          {pending.map((v) => (
            <article key={v.id} className="rounded-[22px] border-[1.5px] border-amber/60 bg-surface p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <Avatar name={v.name} size={44} />
                <div className="min-w-0 flex-1">
                  <h3 className="t-title">{v.name}</h3>
                  <p className="t-meta">
                    {v.transport} · {v.area}
                  </p>
                </div>
                <Badge tone="amber" icon={<Clock className="size-3.5" aria-hidden />}>
                  Applied {fmtAgo(status(v)!.at)}
                </Badge>
              </div>
              <p className="mt-3 t-small text-ink-2">
                <b className="font-semibold text-ink">Available:</b> {(v.availability ?? []).join(' · ') || 'Not given'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button loading={m.pending} onClick={() => approve(v)}>
                  <Check className="size-4.5" aria-hidden /> Approve
                </Button>
                <Button variant="secondary" onClick={() => { setDecline(v); setNote('') }}>
                  <X className="size-4.5" aria-hidden /> Decline
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState compact icon={<Bike />} title="No applications waiting">
          Volunteers apply when they create an account or from their Tasks screen.
        </EmptyState>
      )}

      <div className="mt-10">
        <SectionHead title={`Approved volunteers (${roster.length})`} />
        {roster.length ? (
          <ul className="grid gap-2.5 md:grid-cols-2">
            {roster.map((v) => (
              <li key={v.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
                <Avatar name={v.name} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block t-title">{v.name}</span>
                  <span className="block truncate t-caption">
                    {v.transport} · {v.area} · {(v.availability ?? []).join(', ')}
                  </span>
                </span>
                <span className="text-end">
                  <span className="block t-metric text-xl text-evergreen">{done(v.id)}</span>
                  <span className="block t-caption">delivered</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="t-small text-ink-3">Nobody approved yet.</p>
        )}
      </div>

      <Sheet
        open={!!decline}
        onClose={() => setDecline(null)}
        title={`Decline ${decline?.name}?`}
        footer={
          <Button className="w-full" variant="danger" loading={m.pending} onClick={async () => (await m.run((s) => ({ state: decideMembership(s, orgId, decline!.id, 'declined', note), result: true }), { success: 'Declined. The volunteer can see your reason.' })) && setDecline(null)}>
            Decline application
          </Button>
        }
      >
        <Field label="Reason (shown to the volunteer)" error={m.error ?? undefined}>
          {(a) => <textarea {...a} rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />}
        </Field>
      </Sheet>
    </AppPage>
  )
}

/** Volunteer: which organizations they belong to, applying to more, and availability. */
export function VolunteerMemberships() {
  const { state } = useStore()
  const { session } = useSession()
  const v = state.volunteers.find((x) => x.id === session!.actorId)!
  const verified = state.organizations.filter((o) => o.verification === 'verified')
  const mine = v.memberships ?? []
  const approved = mine.filter((x) => x.status === 'approved')
  const canApply = verified.filter((o) => !mine.some((x) => x.orgId === o.id && x.status !== 'declined'))
  const [applying, setApplying] = useState(false)
  const [editing, setEditing] = useState(false)
  const [avail, setAvail] = useState<string[]>(v.availability ?? [])
  const m = useMutation()
  const name = (id: string) => state.organizations.find((o) => o.id === id)?.name ?? 'Organization'

  return (
    <section aria-labelledby="orgs-h" className="mb-7">
      {!approved.length && (
        <div className="mb-4">
          <Callout tone="warning" icon={<CircleDashed className="size-5" aria-hidden />} title="Waiting for an organization to approve you">
            Tasks appear here once one of the organizations you applied to approves you. Coordinators usually review applications before iftar.
          </Callout>
        </div>
      )}
      <SectionHead id="orgs-h" title="Your organizations" />
      <ul className="flex flex-wrap gap-2">
        {mine.map((x) => (
          <li key={x.orgId}>
            <Badge tone={x.status === 'approved' ? 'green' : x.status === 'pending' ? 'amber' : 'danger'}>
              {name(x.orgId)} · {x.status === 'approved' ? 'Approved' : x.status === 'pending' ? 'Awaiting approval' : 'Declined'}
            </Badge>
            {x.status === 'declined' && x.note && <p className="mt-1 max-w-xs t-caption">“{x.note}”</p>}
          </li>
        ))}
      </ul>
      <p className="mt-2 t-caption">Available: {(v.availability ?? []).join(' · ') || 'not set'}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => { setAvail(v.availability ?? []); setEditing(true) }}>
          Edit availability
        </Button>
        {canApply.length > 0 && (
          <Button size="sm" variant="secondary" onClick={() => setApplying(true)}>
            Join another organization
          </Button>
        )}
      </div>

      <Sheet open={applying} onClose={() => setApplying(false)} title="Join another organization">
        <ul className="grid gap-2">
          {canApply.map((o) => (
            <li key={o.id} className="flex items-center gap-3 rounded-2xl border border-line p-3">
              <Avatar name={o.name} tone={o.tone} square size={40} />
              <span className="min-w-0 flex-1">
                <span className="block t-title">{o.name}</span>
                <span className="block t-caption">
                  {o.kind} · {o.area}
                </span>
              </span>
              <Button size="sm" loading={m.pending} onClick={async () => (await m.run((s) => ({ state: applyToOrg(s, v.id, o.id), result: true }), { success: `Application sent to ${o.name}.` })) && setApplying(false)}>
                Apply
              </Button>
            </li>
          ))}
        </ul>
        {m.error && <p className="mt-3 t-small text-danger">{m.error}</p>}
      </Sheet>

      <Sheet
        open={editing}
        onClose={() => setEditing(false)}
        title="When can you help?"
        footer={
          <Button className="w-full" loading={m.pending} onClick={async () => (await m.run((s) => ({ state: setAvailability(s, v.id, avail), result: true }), { success: 'Availability saved.' })) && setEditing(false)}>
            Save availability
          </Button>
        }
      >
        <div className="grid gap-5">
          <ChoiceGroup name="edays" legend="Days" multiple columns options={AVAILABILITY_DAYS.map((k) => ({ value: k, label: k }))} value={avail.filter((x) => (AVAILABILITY_DAYS as readonly string[]).includes(x))} onChange={(d) => setAvail([...(d as string[]), ...avail.filter((x) => (AVAILABILITY_SLOTS as readonly string[]).includes(x))])} />
          <ChoiceGroup name="eslots" legend="Times" multiple options={AVAILABILITY_SLOTS.map((k) => ({ value: k, label: k }))} value={avail.filter((x) => (AVAILABILITY_SLOTS as readonly string[]).includes(x))} onChange={(d) => setAvail([...avail.filter((x) => (AVAILABILITY_DAYS as readonly string[]).includes(x)), ...(d as string[])])} />
          {m.error && <p className="t-small text-danger">{m.error}</p>}
        </div>
      </Sheet>
    </section>
  )
}
