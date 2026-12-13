// Founder permissions. The founder is a Sufra team member (role 'admin', level 'founder') who can do
// everything: manage the team, pause or restore any account, change any organization's verification,
// take down any request, decide volunteer applications for any organization, and open the app as any
// account to help or check. Every action is a pure function that re-checks the caller is the founder.
import type { Admin, AppState, Session, VerificationStatus } from './types.ts'
import { DomainError, cancelRequest } from './domain.ts'
import { decideMembership } from './accounts.ts'
import { hashPassword } from './seed.ts'

const uid = (p: string) => p + '_' + Math.random().toString(36).slice(2, 9)
const now = () => new Date().toISOString()
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function isFounder(state: AppState, session: Pick<Session, 'role' | 'actorId'> | null | undefined): boolean {
  return session?.role === 'admin' && state.admins.find((a) => a.id === session.actorId)?.level === 'founder'
}

function requireFounder(state: AppState, founderId: string) {
  if (!isFounder(state, { role: 'admin', actorId: founderId })) throw new DomainError('Only the founder can do this.', 'forbidden')
}

/** Display name for any account. */
export function accountName(state: AppState, role: Session['role'], actorId: string): string {
  const list = role === 'donor' ? state.donors : role === 'organization' ? state.organizations : role === 'volunteer' ? state.volunteers : state.admins
  return (list as { id: string; name: string }[]).find((x) => x.id === actorId)?.name ?? 'Unknown'
}

export function setAccountPaused(state: AppState, founderId: string, accountId: string, paused: boolean, reason = ''): AppState {
  requireFounder(state, founderId)
  const a = state.accounts.find((x) => x.id === accountId)
  if (!a) throw new DomainError('Account not found.', 'not-found')
  if (a.role === 'admin' && a.actorId === founderId) throw new DomainError('You can’t pause your own founder account.')
  if (paused && a.paused) throw new DomainError('This account is already paused.', 'stale')
  if (!paused && !a.paused) throw new DomainError('This account is already active.', 'stale')
  if (paused && reason.trim().length < 5) throw new DomainError('Add a short reason. It’s kept on the account.')
  return {
    ...state,
    accounts: state.accounts.map((x) => (x.id === accountId ? { ...x, paused: paused ? { at: now(), reason: reason.trim() } : undefined } : x)),
  }
}

/** Unlike setVerification (pending reviews only), the founder can change any organization at any time, e.g. revoke. */
export function changeVerification(state: AppState, founderId: string, orgId: string, to: VerificationStatus, note: string): AppState {
  requireFounder(state, founderId)
  const o = state.organizations.find((x) => x.id === orgId)
  if (!o) throw new DomainError('Organization not found.', 'not-found')
  if (o.verification === to) throw new DomainError(`This organization is already ${to}.`, 'stale')
  if (to !== 'verified' && note.trim().length < 10) throw new DomainError('Explain why in a sentence. The organization sees this.')
  const verifiedNote = to === 'verified' ? `Verified by the Sufra founder. ${note.trim()}`.trim() : note.trim()
  return { ...state, organizations: state.organizations.map((x) => (x.id === orgId ? { ...x, verification: to, verifiedNote } : x)) }
}

/** Removes a request from donors; open pledges are released exactly as when the organization cancels. */
export function takeDownRequest(state: AppState, founderId: string, requestId: string, reason: string): AppState {
  requireFounder(state, founderId)
  const req = state.requests.find((r) => r.id === requestId)
  if (!req) throw new DomainError('Request not found.', 'not-found')
  if (reason.trim().length < 5) throw new DomainError('Give a reason. Donors and the organization see it.')
  return cancelRequest(state, requestId, req.orgId, `Removed by the Sufra team: ${reason.trim()}`)
}

export function founderDecideMembership(state: AppState, founderId: string, orgId: string, volunteerId: string, decision: 'approved' | 'declined', note = ''): AppState {
  requireFounder(state, founderId)
  return decideMembership(state, orgId, volunteerId, decision, note)
}

export interface TeamDraft {
  name: string
  title: string
  email: string
  password: string
  level: Admin['level']
}

export function validateTeamMember(state: AppState, d: TeamDraft): Partial<Record<keyof TeamDraft, string>> {
  const e: Partial<Record<keyof TeamDraft, string>> = {}
  if (d.name.trim().length < 2) e.name = 'Enter their full name.'
  if (d.title.trim().length < 2) e.title = 'Add a role, e.g. Verification lead.'
  if (!EMAIL.test(d.email.trim())) e.email = 'Enter an email address like name@example.com.'
  else if (state.accounts.some((a) => a.email.toLowerCase() === d.email.trim().toLowerCase())) e.email = 'An account with this email already exists.'
  if (d.password.length < 8) e.password = 'Use at least 8 characters. Share it with them privately.'
  return e
}

export function addTeamMember(state: AppState, founderId: string, d: TeamDraft): AppState {
  requireFounder(state, founderId)
  if (Object.keys(validateTeamMember(state, d)).length) throw new DomainError('Some details need fixing.')
  const admin: Admin = { id: uid('adm'), name: d.name.trim(), title: d.title.trim(), level: d.level }
  return {
    ...state,
    admins: [...state.admins, admin],
    accounts: [
      ...state.accounts,
      { id: uid('acc'), email: d.email.trim().toLowerCase(), passwordHash: hashPassword(d.password), role: 'admin', actorId: admin.id, createdAt: now(), isDemo: false },
    ],
  }
}
