// Founder console: every permission in one place. Accounts (open as, pause, restore), organizations
// (change verification at any time), requests (take down), volunteer applications (decide for any
// organization) and the Sufra team (add members). Each action re-checks founder rights in src/lib/founder.ts.
import { useMemo, useState } from 'react'
import { Building2, ClipboardList, Crown, Eye, Pause, Play, Plus, Search, ShieldCheck, UserPlus, Users, X, Check, Bike } from 'lucide-react'
import { useMutation, useStore } from '../lib/store.tsx'
import { href, navigate } from '../lib/router.tsx'
import { fmtAgo, fmtDate, fmtNum } from '../lib/format.ts'
import { progressOf } from '../lib/domain.ts'
import { todayIso, ROLE_LABEL } from '../lib/seed.ts'
import { accountName, addTeamMember, changeVerification, founderDecideMembership, setAccountPaused, takeDownRequest, validateTeamMember, type TeamDraft } from '../lib/founder.ts'
import type { Account, Role, VerificationStatus } from '../lib/types.ts'
import { AppPage, HOME_FOR } from './AppShell.tsx'
import { Avatar, Badge, Button, Callout, ChoiceGroup, EmptyState, ErrorSummary, Field, Metric, SectionHead, Sheet, VerifiedMark, cx, inputCls } from '../components/ui.tsx'

type Section = 'accounts' | 'organizations' | 'requests' | 'volunteers' | 'team'
const SECTIONS: { id: Section; label: string; icon: typeof Users }[] = [
  { id: 'accounts', label: 'Accounts', icon: Users },
  { id: 'organizations', label: 'Organizations', icon: Building2 },
  { id: 'requests', label: 'Requests', icon: ClipboardList },
  { id: 'volunteers', label: 'Volunteer applications', icon: Bike },
  { id: 'team', label: 'Sufra team', icon: Crown },
]

export function FounderManage({ query }: { query: URLSearchParams }) {
  const { state, session } = useStore()
  const founderId = session!.actorId
  const section = (SECTIONS.some((s) => s.id === query.get('s')) ? query.get('s') : 'accounts') as Section
  const pendingApps = state.volunteers.reduce((n, v) => n + (v.memberships ?? []).filter((m) => m.status === 'pending').length, 0)
  const paused = state.accounts.filter((a) => a.paused).length
  const live = state.requests.filter((r) => r.state === 'active').length

  return (
    <AppPage title="Manage Sufra" eyebrow="Founder · all permissions" subtitle="Everything the team can do, plus accounts, the team itself, and using the app as any account to help or check." wide>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Accounts" value={state.accounts.length} hint={paused ? `${paused} paused` : 'none paused'} icon={<Users className="size-4" aria-hidden />} />
        <Metric label="Organizations" value={state.organizations.length} hint={`${state.organizations.filter((o) => o.verification === 'verified').length} verified`} icon={<Building2 className="size-4" aria-hidden />} />
        <Metric label="Live requests" value={live} icon={<ClipboardList className="size-4" aria-hidden />} />
        <Metric label="Volunteer applications" value={pendingApps} tone={pendingApps ? 'pledged' : 'default'} icon={<Bike className="size-4" aria-hidden />} />
      </div>

      <nav aria-label="Manage sections" className="-mx-4 mt-7 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <ul className="flex w-max gap-2">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a
                href={href(`/app/manage?s=${s.id}`)}
                aria-current={section === s.id ? 'page' : undefined}
                className={cx(
                  'inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold ring-1 transition-colors',
                  section === s.id ? 'bg-evergreen text-white ring-evergreen' : 'bg-surface text-ink-2 ring-line hover:ring-line-strong',
                )}
              >
                <s.icon className="size-4" aria-hidden /> {s.label}
                {s.id === 'volunteers' && pendingApps > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-amber px-1 text-[11px] font-bold text-ink">{pendingApps}</span>}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-6">
        {section === 'accounts' && <AccountsSection founderId={founderId} />}
        {section === 'organizations' && <OrganizationsSection founderId={founderId} />}
        {section === 'requests' && <RequestsSection founderId={founderId} />}
        {section === 'volunteers' && <VolunteersSection founderId={founderId} />}
        {section === 'team' && <TeamSection founderId={founderId} />}
      </div>
    </AppPage>
  )
}

/* ------------------------------------------------------------------ Accounts */
const ROLE_FILTERS: { value: 'all' | Role; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'donor', label: 'Donors' },
  { value: 'organization', label: 'Organizations' },
  { value: 'volunteer', label: 'Volunteers' },
  { value: 'admin', label: 'Sufra team' },
]

function AccountsSection({ founderId }: { founderId: string }) {
  const { state, signIn } = useStore()
  const [q, setQ] = useState('')
  const [role, setRole] = useState<'all' | Role>('all')
  const [pausing, setPausing] = useState<Account | null>(null)
  const [reason, setReason] = useState('')
  const m = useMutation()
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return state.accounts
      .filter((a) => role === 'all' || a.role === role)
      .map((a) => ({ a, name: accountName(state, a.role, a.actorId) }))
      .filter(({ a, name }) => !term || name.toLowerCase().includes(term) || a.email.includes(term))
  }, [state, q, role])

  const openAs = (a: Account) => {
    signIn(a.role, a.actorId, { role: 'admin', actorId: founderId })
    setTimeout(() => navigate(HOME_FOR[a.role], { replace: true }), 0)
  }

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block flex-1">
          <span className="sr-only">Search accounts</span>
          <Search className="pointer-events-none absolute start-4 top-1/2 size-4.5 -translate-y-1/2 text-ink-3" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email" className={cx(inputCls, 'ps-11')} />
        </label>
        <div role="group" aria-label="Filter by role" className="flex flex-wrap gap-1.5">
          {ROLE_FILTERS.map((f) => (
            <button key={f.value} aria-pressed={role === f.value} onClick={() => setRole(f.value)} className={cx('min-h-10 rounded-full px-3.5 text-sm font-semibold ring-1', role === f.value ? 'bg-green-soft text-evergreen ring-green/40' : 'bg-surface text-ink-2 ring-line')}>
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-3 t-meta" aria-live="polite">{rows.length} {rows.length === 1 ? 'account' : 'accounts'}</p>
      <ul className="mt-2 grid gap-2.5">
        {rows.map(({ a, name }) => {
          const self = a.role === 'admin' && a.actorId === founderId
          const org = a.role === 'organization' ? state.organizations.find((o) => o.id === a.actorId) : null
          return (
            <li key={a.id} className={cx('flex flex-wrap items-center gap-3 rounded-2xl border bg-surface p-3.5', a.paused ? 'border-danger/40' : 'border-line')}>
              <Avatar name={name} tone={org?.tone ?? '#1F5D4E'} size={42} square={!!org} />
              <div className="min-w-0 flex-1 basis-48">
                <p className="truncate t-title">
                  {name} {self && <span className="t-caption">(you)</span>}
                </p>
                <p className="truncate t-meta">{a.email} · {a.role === 'admin' ? state.admins.find((x) => x.id === a.actorId)?.title : ROLE_LABEL[a.role]} · joined {fmtAgo(a.createdAt)}</p>
                {a.paused && <p className="mt-1 t-small text-danger">Paused {fmtAgo(a.paused.at)}: {a.paused.reason}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {a.isDemo && <Badge>Demo</Badge>}
                {a.paused && <Badge tone="danger">Paused</Badge>}
                {!self && (
                  <>
                    <Button size="sm" variant="secondary" onClick={() => openAs(a)} aria-label={`Open Sufra as ${name}`}>
                      <Eye className="size-4" aria-hidden /> Open as
                    </Button>
                    {a.paused ? (
                      <Button size="sm" variant="ghost" loading={m.pending} onClick={() => m.run((s) => ({ state: setAccountPaused(s, founderId, a.id, false), result: true }), { success: `${name} can log in again.` })}>
                        <Play className="size-4" aria-hidden /> Restore
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => { setPausing(a); setReason('') }}>
                        <Pause className="size-4" aria-hidden /> Pause
                      </Button>
                    )}
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {!rows.length && <EmptyState compact icon={<Search />} title="No accounts match">Try another name, email or role.</EmptyState>}
      <Sheet
        open={!!pausing}
        onClose={() => setPausing(null)}
        title={`Pause ${pausing ? accountName(state, pausing.role, pausing.actorId) : ''}?`}
        footer={
          <Button className="w-full" variant="danger" loading={m.pending} onClick={async () => (await m.run((s) => ({ state: setAccountPaused(s, founderId, pausing!.id, true, reason), result: true }), { success: 'Account paused. They can’t log in until you restore it.' })) && setPausing(null)}>
            Pause account
          </Button>
        }
      >
        <p className="mb-4 t-small text-ink-2">They won’t be able to log in. Their requests, pledges and history stay as they are, and you can restore the account at any time.</p>
        <Field label="Reason" hint="Kept on the account for the team." error={m.error ?? undefined}>
          {(p) => <textarea {...p} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls} />}
        </Field>
      </Sheet>
    </>
  )
}

/* ------------------------------------------------------------------ Organizations */
const VERIFY_OPTIONS: { value: VerificationStatus; label: string; description: string }[] = [
  { value: 'verified', label: 'Verified', description: 'Requests are visible to donors.' },
  { value: 'pending', label: 'Pending review', description: 'Requests are held from donors while the team re-checks.' },
  { value: 'declined', label: 'Declined', description: 'The organization can’t publish requests.' },
]

function OrganizationsSection({ founderId }: { founderId: string }) {
  const { state } = useStore()
  const [editing, setEditing] = useState<string | null>(null)
  const [to, setTo] = useState<VerificationStatus>('verified')
  const [note, setNote] = useState('')
  const m = useMutation()
  const org = editing ? state.organizations.find((o) => o.id === editing) : null
  return (
    <>
      <Callout tone="info" title="You can change any organization at any time">The team’s Verification screen only reviews new registrations. Here you can also revoke or reinstate a verified organization.</Callout>
      <ul className="mt-4 grid gap-2.5 md:grid-cols-2">
        {state.organizations.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
            <Avatar name={o.name} tone={o.tone} size={42} square />
            <div className="min-w-0 flex-1 basis-40">
              <p className="truncate t-title">{o.name}</p>
              <p className="t-meta">{o.kind} · {o.area} · {state.requests.filter((r) => r.orgId === o.id).length} requests</p>
            </div>
            <VerifiedMark org={o} />
            <Button size="sm" variant="secondary" onClick={() => { setEditing(o.id); setTo(o.verification === 'verified' ? 'pending' : 'verified'); setNote('') }}>
              <ShieldCheck className="size-4" aria-hidden /> Change
            </Button>
          </li>
        ))}
      </ul>
      <Sheet
        open={!!org}
        onClose={() => setEditing(null)}
        title={`Verification for ${org?.name ?? ''}`}
        footer={
          <Button className="w-full" variant={to === 'verified' ? 'primary' : 'danger'} loading={m.pending} onClick={async () => (await m.run((s) => ({ state: changeVerification(s, founderId, editing!, to, note), result: true }), { success: to === 'verified' ? 'Verified. Their requests are visible to donors.' : 'Updated. Their requests are now hidden from donors.' })) && setEditing(null)}>
            Save verification
          </Button>
        }
      >
        <div className="grid gap-4">
          <ChoiceGroup legend="Status" name="verify-status" columns options={VERIFY_OPTIONS} value={to} onChange={(v) => setTo(v as VerificationStatus)} />
          <Field label={to === 'verified' ? 'What did you check?' : 'Reason (shown to the organization)'} optional={to === 'verified'} error={m.error ?? undefined}>
            {(p) => <textarea {...p} rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />}
          </Field>
        </div>
      </Sheet>
    </>
  )
}

/* ------------------------------------------------------------------ Requests */
function RequestsSection({ founderId }: { founderId: string }) {
  const { state } = useStore()
  const today = todayIso()
  const [removing, setRemoving] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const m = useMutation()
  const active = state.requests.filter((r) => r.state === 'active').sort((a, b) => a.date.localeCompare(b.date))
  const req = removing ? state.requests.find((r) => r.id === removing) : null
  return (
    <>
      <SectionHead title={`Live requests (${active.length})`} />
      {active.length ? (
        <ul className="grid gap-2.5">
          {active.map((r) => {
            const p = progressOf(state, r, today)
            const org = state.organizations.find((o) => o.id === r.orgId)!
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
                <div className="min-w-0 flex-1 basis-56">
                  <a href={href(`/app/r/${r.id}`)} className="t-title hover:underline">{r.title}</a>
                  <p className="t-meta">{org.name} · {fmtDate(r.date, today)} · {fmtNum(p.committed)} of {fmtNum(p.needed)} meals committed</p>
                </div>
                {org.verification !== 'verified' && <Badge tone="warning">Hidden: org not verified</Badge>}
                <Button size="sm" variant="ghost" onClick={() => { setRemoving(r.id); setReason('') }}>
                  <X className="size-4" aria-hidden /> Take down
                </Button>
              </li>
            )
          })}
        </ul>
      ) : (
        <EmptyState compact icon={<ClipboardList />} title="No live requests" />
      )}
      <Sheet
        open={!!req}
        onClose={() => setRemoving(null)}
        title="Take down this request?"
        footer={
          <Button className="w-full" variant="danger" loading={m.pending} onClick={async () => (await m.run((s) => ({ state: takeDownRequest(s, founderId, removing!, reason), result: true }), { success: 'Request taken down. Donors with open pledges were told why.' })) && setRemoving(null)}>
            Take down request
          </Button>
        }
      >
        <p className="mb-4 t-small text-ink-2">“{req?.title}” is removed from donors. Open pledges are released exactly as if the organization had cancelled, and everyone involved sees your reason.</p>
        <Field label="Reason" error={m.error ?? undefined}>
          {(p) => <textarea {...p} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls} />}
        </Field>
      </Sheet>
    </>
  )
}

/* ------------------------------------------------------------------ Volunteer applications */
function VolunteersSection({ founderId }: { founderId: string }) {
  const { state } = useStore()
  const [declining, setDeclining] = useState<{ vid: string; orgId: string } | null>(null)
  const [note, setNote] = useState('')
  const m = useMutation()
  const apps = state.volunteers.flatMap((v) => (v.memberships ?? []).filter((x) => x.status === 'pending').map((x) => ({ v, m: x })))
  return (
    <>
      <Callout tone="info">Organizations usually decide their own volunteers. Step in here when one is slow to respond.</Callout>
      <ul className="mt-4 grid gap-2.5">
        {apps.map(({ v, m: mem }) => {
          const org = state.organizations.find((o) => o.id === mem.orgId)
          return (
            <li key={v.id + mem.orgId} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
              <Avatar name={v.name} size={42} />
              <div className="min-w-0 flex-1 basis-48">
                <p className="t-title">{v.name}</p>
                <p className="t-meta">Applied to {org?.name} {fmtAgo(mem.at)} · {v.transport} · {v.area}</p>
              </div>
              <Button size="sm" loading={m.pending} onClick={() => m.run((s) => ({ state: founderDecideMembership(s, founderId, mem.orgId, v.id, 'approved'), result: true }), { success: `${v.name} can now take ${org?.name}’s tasks.` })}>
                <Check className="size-4" aria-hidden /> Approve
              </Button>
              <Button size="sm" variant="ghost" onClick={() => { setDeclining({ vid: v.id, orgId: mem.orgId }); setNote('') }}>
                <X className="size-4" aria-hidden /> Decline
              </Button>
            </li>
          )
        })}
      </ul>
      {!apps.length && <EmptyState compact icon={<Bike />} title="No applications waiting" />}
      <Sheet
        open={!!declining}
        onClose={() => setDeclining(null)}
        title="Decline this application?"
        footer={
          <Button className="w-full" variant="danger" loading={m.pending} onClick={async () => (await m.run((s) => ({ state: founderDecideMembership(s, founderId, declining!.orgId, declining!.vid, 'declined', note), result: true }), { success: 'Declined. The volunteer can see your reason.' })) && setDeclining(null)}>
            Decline application
          </Button>
        }
      >
        <Field label="Reason (shown to the volunteer)" error={m.error ?? undefined}>
          {(p) => <textarea {...p} rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />}
        </Field>
      </Sheet>
    </>
  )
}

/* ------------------------------------------------------------------ Team */
const EMPTY_TEAM: TeamDraft = { name: '', title: '', email: '', password: '', level: 'operations' }

function TeamSection({ founderId }: { founderId: string }) {
  const { state } = useStore()
  const [open, setOpen] = useState(false)
  const [d, setD] = useState<TeamDraft>(EMPTY_TEAM)
  const [tried, setTried] = useState(false)
  const m = useMutation()
  const errors = tried ? validateTeamMember(state, d) : {}
  const set = (k: keyof TeamDraft) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value })
  const submit = async () => {
    setTried(true)
    if (Object.keys(validateTeamMember(state, d)).length) return
    const ok = await m.run((s) => ({ state: addTeamMember(s, founderId, d), result: true }), { success: `${d.name.trim()} can now log in with ${d.email.trim().toLowerCase()}.` })
    if (ok) { setOpen(false); setD(EMPTY_TEAM); setTried(false) }
  }
  return (
    <>
      <SectionHead title={`Sufra team (${state.admins.length})`} action={<Button size="sm" onClick={() => { setOpen(true); setD(EMPTY_TEAM); setTried(false) }}><Plus className="size-4" aria-hidden /> Add team member</Button>} />
      <ul className="grid gap-2.5 md:grid-cols-2">
        {state.admins.map((a) => {
          const acc = state.accounts.find((x) => x.role === 'admin' && x.actorId === a.id)
          return (
            <li key={a.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
              <Avatar name={a.name} size={42} />
              <div className="min-w-0 flex-1">
                <p className="truncate t-title">{a.name} {a.id === founderId && <span className="t-caption">(you)</span>}</p>
                <p className="truncate t-meta">{a.title}{acc ? ` · ${acc.email}` : ''}</p>
              </div>
              <Badge tone={a.level === 'founder' ? 'warning' : 'neutral'} icon={a.level === 'founder' ? <Crown className="size-3.5" aria-hidden /> : undefined}>{a.level === 'founder' ? 'Founder' : 'Operations'}</Badge>
            </li>
          )
        })}
      </ul>
      <p className="mt-4 t-small text-ink-3">Operations staff verify organizations and resolve issues. Founders can also do everything on this screen. Pause a team member from Accounts.</p>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Add a team member"
        footer={
          <Button className="w-full" loading={m.pending} onClick={submit}>
            <UserPlus className="size-4.5" aria-hidden /> Add team member
          </Button>
        }
      >
        <div className="grid gap-4">
          {tried && Object.keys(errors).length > 0 && <ErrorSummary errors={Object.values(errors) as string[]} />}
          <Field label="Full name" error={errors.name}>{(p) => <input {...p} value={d.name} onChange={set('name')} autoComplete="off" className={inputCls} />}</Field>
          <Field label="Role on the team" hint="For example: Verification lead" error={errors.title}>{(p) => <input {...p} value={d.title} onChange={set('title')} className={inputCls} />}</Field>
          <Field label="Email" error={errors.email}>{(p) => <input {...p} type="email" value={d.email} onChange={set('email')} autoComplete="off" className={inputCls} />}</Field>
          <Field label="Temporary password" hint="At least 8 characters. Share it with them privately." error={errors.password}>{(p) => <input {...p} type="text" value={d.password} onChange={set('password')} autoComplete="new-password" className={inputCls} />}</Field>
          <ChoiceGroup
            legend="Permissions"
            name="team-level"
            columns
            value={d.level}
            onChange={(v) => setD({ ...d, level: v as TeamDraft['level'] })}
            options={[
              { value: 'operations', label: 'Operations', description: 'Verification and issues.' },
              { value: 'founder', label: 'Founder', description: 'Every permission, including this screen.' },
            ]}
          />
          {m.error && <Callout tone="danger">{m.error}</Callout>}
        </div>
      </Sheet>
    </>
  )
}
