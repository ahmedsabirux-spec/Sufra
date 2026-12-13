// Accounts, registration and onboarding rules. Pure functions over AppState, run through the simulated
// backend (api.ts) exactly like every other mutation, so swapping in Supabase Auth later only replaces the
// calls, not the screens.
import type { Account, AppState, Donor, Membership, Organization, OrgDocument, Role, Volunteer } from './types.ts'
import { DomainError, type Errors } from './domain.ts'
import { hashPassword } from './seed.ts'

const uid = (p: string) => p + '_' + Math.random().toString(36).slice(2, 9)
const now = () => new Date().toISOString()
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const AVAILABILITY_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
export const AVAILABILITY_SLOTS = ['Afternoon (1–4 PM)', 'Before iftar (4–7 PM)', 'After taraweeh'] as const

export interface Credentials {
  name: string
  email: string
  password: string
}

export function validateCredentials(state: AppState, c: Credentials): Errors<Credentials> {
  const e: Errors<Credentials> = {}
  if (c.name.trim().length < 2) e.name = 'Enter your full name.'
  if (!EMAIL.test(c.email.trim())) e.email = 'Enter an email address like name@example.com.'
  else if (state.accounts.some((a) => a.email.toLowerCase() === c.email.trim().toLowerCase())) e.email = 'An account with this email already exists. Log in instead.'
  if (c.password.length < 8) e.password = 'Use at least 8 characters.'
  return e
}

function account(role: Role, actorId: string, c: { email: string; password: string }): Account {
  return { id: uid('acc'), email: c.email.trim().toLowerCase(), passwordHash: hashPassword(c.password), role, actorId, createdAt: now(), isDemo: false }
}

/** Checks email and password. Same message for unknown email and wrong password, so accounts can't be probed. */
export function login(state: AppState, email: string, password: string): { role: Role; actorId: string } {
  const a = state.accounts.find((x) => x.email === email.trim().toLowerCase())
  if (!a || a.passwordHash !== hashPassword(password)) throw new DomainError('That email and password don’t match an account. Check both and try again.')
  if (a.paused) throw new DomainError('This account is paused by the Sufra team. Email help@sufra.example to ask why.')
  return { role: a.role, actorId: a.actorId }
}

/* ------------------------------------------------------------------ Donor */
export interface DonorDraft extends Credentials {
  kind: Donor['kind']
  area: string
}
export function validateDonor(state: AppState, d: DonorDraft): Errors<DonorDraft> {
  const e: Errors<DonorDraft> = validateCredentials(state, d)
  if (d.area.trim().length < 2) e.area = 'Tell organizations roughly where you are, e.g. F-10, Islamabad.'
  return e
}
export function registerDonor(state: AppState, d: DonorDraft): { state: AppState; result: { role: Role; actorId: string } } {
  if (Object.keys(validateDonor(state, d)).length) throw new DomainError('Some details need fixing.')
  const donor: Donor = { id: uid('don'), name: d.name.trim(), kind: d.kind, area: d.area.trim(), about: d.kind === 'Individual' ? 'Gives meals on behalf of their household' : `${d.kind} giving meals during Ramadan` }
  return { state: { ...state, donors: [...state.donors, donor], accounts: [...state.accounts, account('donor', donor.id, d)] }, result: { role: 'donor', actorId: donor.id } }
}

/* ------------------------------------------------------------------ Volunteer */
export interface VolunteerDraft extends Credentials {
  area: string
  transport: Volunteer['transport']
  availability: string[]
  orgIds: string[]
}
export function validateVolunteer(state: AppState, d: VolunteerDraft): Errors<VolunteerDraft> {
  const e: Errors<VolunteerDraft> = validateCredentials(state, d)
  if (d.area.trim().length < 2) e.area = 'Enter the area you can cover, e.g. G-10, Islamabad.'
  if (!d.availability.some((x) => (AVAILABILITY_DAYS as readonly string[]).includes(x))) e.availability = 'Pick at least one day.'
  else if (!d.availability.some((x) => (AVAILABILITY_SLOTS as readonly string[]).includes(x))) e.availability = 'Pick at least one time of day.'
  if (!d.orgIds.length) e.orgIds = 'Choose at least one organization to volunteer with.'
  return e
}
export function registerVolunteer(state: AppState, d: VolunteerDraft): { state: AppState; result: { role: Role; actorId: string } } {
  if (Object.keys(validateVolunteer(state, d)).length) throw new DomainError('Some details need fixing.')
  const vol: Volunteer = {
    id: uid('vol'),
    name: d.name.trim(),
    area: d.area.trim(),
    transport: d.transport,
    availability: d.availability,
    memberships: d.orgIds.map((orgId) => ({ orgId, status: 'pending' as const, at: now() })),
  }
  return { state: { ...state, volunteers: [...state.volunteers, vol], accounts: [...state.accounts, account('volunteer', vol.id, d)] }, result: { role: 'volunteer', actorId: vol.id } }
}

export function applyToOrg(state: AppState, volunteerId: string, orgId: string): AppState {
  const v = state.volunteers.find((x) => x.id === volunteerId)
  const o = state.organizations.find((x) => x.id === orgId)
  if (!v || !o) throw new DomainError('Not found.', 'not-found')
  if (o.verification !== 'verified') throw new DomainError('You can only join verified organizations.')
  const existing = v.memberships?.find((m) => m.orgId === orgId)
  if (existing && existing.status !== 'declined') throw new DomainError('You’ve already applied to this organization.', 'stale')
  const m: Membership = { orgId, status: 'pending', at: now() }
  return { ...state, volunteers: state.volunteers.map((x) => (x.id === volunteerId ? { ...x, memberships: [...(x.memberships ?? []).filter((y) => y.orgId !== orgId), m] } : x)) }
}

export function decideMembership(state: AppState, orgId: string, volunteerId: string, decision: 'approved' | 'declined', note = ''): AppState {
  const v = state.volunteers.find((x) => x.id === volunteerId)
  const m = v?.memberships?.find((y) => y.orgId === orgId)
  if (!v || !m) throw new DomainError('Application not found.', 'not-found')
  if (m.status !== 'pending') throw new DomainError('This application has already been decided.', 'stale')
  if (decision === 'declined' && note.trim().length < 5) throw new DomainError('Give a short reason so the volunteer understands.')
  return {
    ...state,
    volunteers: state.volunteers.map((x) =>
      x.id === volunteerId ? { ...x, memberships: x.memberships!.map((y) => (y.orgId === orgId ? { ...y, status: decision, at: now(), note: note.trim() || undefined } : y)) } : x,
    ),
  }
}

export function setAvailability(state: AppState, volunteerId: string, availability: string[]): AppState {
  if (!availability.length) throw new DomainError('Pick at least one day and time.')
  return { ...state, volunteers: state.volunteers.map((x) => (x.id === volunteerId ? { ...x, availability } : x)) }
}

/** Organizations a volunteer may take tasks for. */
export function approvedOrgIds(v: Volunteer | undefined): Set<string> {
  return new Set((v?.memberships ?? []).filter((m) => m.status === 'approved').map((m) => m.orgId))
}

/* ------------------------------------------------------------------ Organization onboarding */
export interface OrgDraft extends Credentials {
  orgName: string
  kind: Organization['kind']
  phone: string
  area: string
  about: string
  servesSince: string
  regNumber: string
  documents: Omit<OrgDocument, 'id' | 'uploadedAt'>[]
}

export const ORG_STEPS: { title: string; fields: (keyof OrgDraft)[] }[] = [
  { title: 'Your organization', fields: ['orgName', 'kind', 'name', 'phone', 'email', 'password'] },
  { title: 'Where you serve', fields: ['area', 'about', 'servesSince'] },
  { title: 'Proof', fields: ['regNumber', 'documents'] },
  { title: 'Review', fields: [] },
]

export function validateOrg(state: AppState, d: OrgDraft): Errors<OrgDraft> {
  const e: Errors<OrgDraft> = validateCredentials(state, d)
  if (d.orgName.trim().length < 3) e.orgName = 'Enter the organization’s name as people know it.'
  if (state.organizations.some((o) => o.name.toLowerCase() === d.orgName.trim().toLowerCase())) e.orgName = 'An organization with this name is already registered.'
  if (!/^[+\d][\d\s-]{8,}$/.test(d.phone.trim())) e.phone = 'Enter a phone number the Sufra team can call, e.g. +92 300 1234567.'
  if (d.area.trim().length < 2) e.area = 'Enter your general service area, e.g. G-9, Islamabad. Never a home address.'
  if (d.about.trim().length < 30) e.about = 'Describe who you serve and how, in at least 30 characters.'
  if (!/^(19|20)\d\d$/.test(d.servesSince.trim())) e.servesSince = 'Enter a year, e.g. 2016.'
  const hasProof = d.documents.some((x) => x.kind === 'Registration certificate' || x.kind === 'Letter on letterhead')
  if (!hasProof) e.documents = 'Add a registration certificate or a letter on letterhead.'
  else if (d.documents.some((x) => x.sizeKb > 10240)) e.documents = 'Each file must be under 10 MB.'
  if (!d.regNumber.trim() && !d.documents.some((x) => x.kind === 'Letter on letterhead')) e.regNumber = 'Enter your registration number, or add a letter on letterhead instead.'
  return e
}

export function registerOrganization(state: AppState, d: OrgDraft): { state: AppState; result: { role: Role; actorId: string } } {
  if (Object.keys(validateOrg(state, d)).length) throw new DomainError('Some details need fixing.')
  const at = now()
  const org: Organization = {
    id: uid('org'),
    name: d.orgName.trim(),
    kind: d.kind,
    area: d.area.trim(),
    verification: 'pending',
    verifiedNote: 'Documents submitted — awaiting review by the Sufra team. Requests stay hidden from donors until verified.',
    about: d.about.trim(),
    servesSince: d.servesSince.trim(),
    coordinator: d.name.trim(),
    tone: '#0E5A4A',
    isDemo: false,
    contactPhone: d.phone.trim(),
    regNumber: d.regNumber.trim(),
    documents: d.documents.map((x) => ({ ...x, id: uid('doc'), uploadedAt: at })),
    submittedAt: at,
  }
  return { state: { ...state, organizations: [...state.organizations, org], accounts: [...state.accounts, account('organization', org.id, d)] }, result: { role: 'organization', actorId: org.id } }
}

/** Resubmit after a decline: new documents go back into the review queue. */
export function resubmitOrganization(state: AppState, orgId: string, regNumber: string, documents: Omit<OrgDocument, 'id' | 'uploadedAt'>[]): AppState {
  const o = state.organizations.find((x) => x.id === orgId)
  if (!o) throw new DomainError('Organization not found.', 'not-found')
  if (o.verification !== 'declined') throw new DomainError('Only a declined organization can resubmit.', 'stale')
  if (!documents.length) throw new DomainError('Add at least one document.')
  const at = now()
  return {
    ...state,
    organizations: state.organizations.map((x) =>
      x.id === orgId
        ? { ...x, verification: 'pending', verifiedNote: 'New documents submitted — awaiting review by the Sufra team.', regNumber: regNumber.trim() || x.regNumber, documents: [...(x.documents ?? []), ...documents.map((d) => ({ ...d, id: uid('doc'), uploadedAt: at }))], submittedAt: at }
        : x,
    ),
  }
}
