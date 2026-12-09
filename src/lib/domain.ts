// Pure domain logic for Sufra. No React, no storage — easy to test.
import type {
  AppState,
  Contribution,
  ContributionStatus,
  Handover,
  MealRequest,
  MealType,
  Role,
} from './types.ts'

// ---------- Quantities ----------

/** Statuses that hold capacity on a request (so two donors can't over-pledge the same meals). */
export const RESERVING: ContributionStatus[] = ['pending', 'clarification', 'accepted', 'completed']

export interface RequestProgress {
  needed: number
  delivered: number // confirmed received by the organization
  accepted: number // accepted, awaiting handover (excludes delivered)
  awaitingReview: number // pending + clarification
  remaining: number // open for new pledges
  committedPct: number
  status: RequestStatus
}

export type RequestStatus = 'open' | 'fully-pledged' | 'fulfilled' | 'delivered' | 'closed'

export function contributionsFor(state: AppState, requestId: string): Contribution[] {
  return state.contributions.filter((c) => c.requestId === requestId)
}

export function sumBy(list: Contribution[], statuses: ContributionStatus[]): number {
  return list.filter((c) => statuses.includes(c.status)).reduce((n, c) => n + c.quantity, 0)
}

export function progressOf(state: AppState, req: MealRequest): RequestProgress {
  const list = contributionsFor(state, req.id)
  const delivered = sumBy(list, ['completed'])
  const accepted = sumBy(list, ['accepted'])
  const awaitingReview = sumBy(list, ['pending', 'clarification'])
  const committed = delivered + accepted + awaitingReview
  const remaining = Math.max(0, req.mealsNeeded - committed)
  let status: RequestStatus = 'open'
  if (delivered >= req.mealsNeeded) status = 'delivered'
  else if (delivered + accepted >= req.mealsNeeded) status = 'fulfilled'
  else if (remaining === 0) status = 'fully-pledged'
  if (req.closed && status !== 'delivered') status = 'closed'
  return {
    needed: req.mealsNeeded,
    delivered,
    accepted,
    awaitingReview,
    remaining: req.closed ? 0 : remaining,
    committedPct: Math.min(100, Math.round((committed / req.mealsNeeded) * 100)),
    status,
  }
}

export function isOpenForPledges(state: AppState, req: MealRequest, today: string): boolean {
  return !req.closed && req.date >= today && progressOf(state, req).remaining > 0
}

// ---------- Impact ----------

export interface Impact {
  mealsPledged: number // every pledge not declined or cancelled
  mealsAccepted: number // accepted + delivered
  mealsDelivered: number // confirmed by the receiving organization only
  completedContributions: number
  activeOrganizations: number
  contributors: number
}

export function impactOf(state: AppState, filter?: (c: Contribution) => boolean): Impact {
  const list = filter ? state.contributions.filter(filter) : state.contributions
  const completed = list.filter((c) => c.status === 'completed')
  const activeOrgIds = new Set(
    state.requests.filter((r) => !r.closed).map((r) => r.orgId),
  )
  return {
    mealsPledged: sumBy(list, RESERVING),
    mealsAccepted: sumBy(list, ['accepted', 'completed']),
    mealsDelivered: sumBy(list, ['completed']), // each contribution counted once — completed is terminal
    completedContributions: completed.length,
    activeOrganizations: activeOrgIds.size,
    contributors: new Set(completed.map((c) => c.donorId)).size,
  }
}

// ---------- Transitions ----------

type Action = 'accept' | 'decline' | 'clarify' | 'reply' | 'cancel' | 'complete'

const ALLOWED: Record<Action, { from: ContributionStatus[]; by: Role[]; to: ContributionStatus }> = {
  accept: { from: ['pending', 'clarification'], by: ['organization'], to: 'accepted' },
  decline: { from: ['pending', 'clarification'], by: ['organization'], to: 'declined' },
  clarify: { from: ['pending'], by: ['organization'], to: 'clarification' },
  reply: { from: ['clarification'], by: ['donor'], to: 'pending' },
  cancel: { from: ['pending', 'clarification', 'accepted'], by: ['donor', 'organization'], to: 'cancelled' },
  complete: { from: ['accepted'], by: ['organization'], to: 'completed' },
}

export class DomainError extends Error {}

export function canDo(c: Contribution, action: Action, role: Role): boolean {
  const rule = ALLOWED[action]
  return rule.from.includes(c.status) && rule.by.includes(role)
}

export const nowIso = () => new Date().toISOString()

function makeCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000))
}

export function transition(
  state: AppState,
  contributionId: string,
  action: Action,
  role: Role,
  opts: { note?: string; code?: string } = {},
): AppState {
  const c = state.contributions.find((x) => x.id === contributionId)
  if (!c) throw new DomainError('Contribution not found.')
  if (!canDo(c, action, role)) {
    throw new DomainError(`This contribution is ${c.status} and can't be changed that way.`)
  }
  if (action === 'clarify' && !opts.note?.trim()) throw new DomainError('Add a question for the donor.')
  if (action === 'reply' && !opts.note?.trim()) throw new DomainError('Add a reply for the organization.')
  if (action === 'complete') {
    if (!opts.code || opts.code.trim() !== c.handoverCode) {
      throw new DomainError("That handover code doesn't match. Ask the donor to show the code from their Sufra contribution page.")
    }
  }
  const to = ALLOWED[action].to
  const updated: Contribution = {
    ...c,
    status: to,
    handoverCode: action === 'accept' ? makeCode() : c.handoverCode,
    history: [...c.history, { status: to, at: nowIso(), by: role, note: opts.note?.trim() || undefined }],
  }
  return { ...state, contributions: state.contributions.map((x) => (x.id === c.id ? updated : x)) }
}

// ---------- Creation + validation ----------

export interface RequestDraft {
  title: string
  mealType: MealType | ''
  mealsNeeded: string
  date: string
  windowStart: string
  windowEnd: string
  handover: Handover | ''
  area: string
  requirements: string[]
  notes: string
  coordination: string
}

export type Errors<T> = Partial<Record<keyof T, string>>

export function validateRequest(d: RequestDraft, today: string): Errors<RequestDraft> {
  const e: Errors<RequestDraft> = {}
  const n = Number(d.mealsNeeded)
  if (d.title.trim().length < 6) e.title = 'Give the request a clear title (at least 6 characters).'
  if (!d.mealType) e.mealType = 'Choose the type of meal you need.'
  if (!d.mealsNeeded.trim()) e.mealsNeeded = 'Enter how many meals you need.'
  else if (!Number.isInteger(n) || n < 1) e.mealsNeeded = 'Enter a whole number of meals, 1 or more.'
  else if (n > 5000) e.mealsNeeded = 'For more than 5,000 meals, split this into several requests.'
  if (!d.date) e.date = 'Choose the date the meals are needed.'
  else if (d.date < today) e.date = 'The date can’t be in the past.'
  if (!d.windowStart || !d.windowEnd) e.windowStart = 'Set the start and end of the handover window.'
  else if (d.windowEnd <= d.windowStart) e.windowStart = 'The window must end after it starts.'
  if (!d.handover) e.handover = 'Choose how food reaches you.'
  if (d.area.trim().length < 3) e.area = 'Add a general area, e.g. “G-9, Islamabad”. Don’t add a street address.'
  if (d.coordination.trim().length < 10) e.coordination = 'Add instructions for accepted donors (gate, contact person, timing).'
  return e
}

export function createRequest(state: AppState, orgId: string, d: RequestDraft): { state: AppState; id: string } {
  const id = 'req_' + Math.random().toString(36).slice(2, 9)
  const req: MealRequest = {
    id,
    orgId,
    title: d.title.trim(),
    mealType: d.mealType as MealType,
    mealsNeeded: Number(d.mealsNeeded),
    date: d.date,
    windowStart: d.windowStart,
    windowEnd: d.windowEnd,
    handover: d.handover as Handover,
    area: d.area.trim(),
    requirements: d.requirements,
    notes: d.notes.trim(),
    coordination: d.coordination.trim(),
    createdAt: nowIso(),
    closed: false,
    isDemo: false,
  }
  return { state: { ...state, requests: [req, ...state.requests] }, id }
}

export interface ContributionDraft {
  quantity: string
  foodDescription: string
  preparation: string
  handover: Handover | ''
  cookedAt: string
  arrivalTime: string
  donorPhoneNote: string
  safetyAcknowledged: boolean
}

export function validateContribution(
  state: AppState,
  req: MealRequest,
  d: ContributionDraft,
  today: string,
): Errors<ContributionDraft> {
  const e: Errors<ContributionDraft> = {}
  const { remaining } = progressOf(state, req)
  const q = Number(d.quantity)
  if (req.closed || req.date < today) e.quantity = 'This request is no longer accepting contributions.'
  else if (remaining === 0) e.quantity = 'This request is already fully pledged.'
  else if (!d.quantity.trim()) e.quantity = 'Enter how many meals you can give.'
  else if (!Number.isInteger(q) || q < 1) e.quantity = 'Enter a whole number of meals, 1 or more.'
  else if (q > remaining) e.quantity = `Only ${remaining} meals are still needed. Enter ${remaining} or fewer.`
  if (d.foodDescription.trim().length < 4) e.foodDescription = 'Describe the food, e.g. “Chicken biryani boxes with dates”.'
  if (d.preparation.trim().length < 6) e.preparation = 'Say when and where it’s cooked and how it’s kept until handover.'
  if (!d.handover) e.handover = 'Choose how the food will be handed over.'
  else if (req.handover !== 'Either' && d.handover !== req.handover && d.handover !== 'Either')
    e.handover = `This organization asked for: ${req.handover}.`
  if (!d.arrivalTime) e.arrivalTime = 'Choose a handover time.'
  else if (d.arrivalTime < req.windowStart || d.arrivalTime > req.windowEnd)
    e.arrivalTime = `Pick a time between ${req.windowStart} and ${req.windowEnd}.`
  if (!d.cookedAt) e.cookedAt = 'Enter roughly when the food will be cooked.'
  else if (d.arrivalTime && d.cookedAt > d.arrivalTime) e.cookedAt = 'Cooking time should be before the handover time.'
  if (!d.safetyAcknowledged) e.safetyAcknowledged = 'Please confirm the food-handling commitments.'
  return e
}

export function createContribution(
  state: AppState,
  req: MealRequest,
  donorId: string,
  d: ContributionDraft,
  today: string,
): { state: AppState; id: string } {
  const errs = validateContribution(state, req, d, today)
  if (Object.keys(errs).length) throw new DomainError(Object.values(errs)[0] as string)
  const id = 'con_' + Math.random().toString(36).slice(2, 9)
  const at = nowIso()
  const c: Contribution = {
    id,
    requestId: req.id,
    donorId,
    quantity: Number(d.quantity),
    foodDescription: d.foodDescription.trim(),
    preparation: d.preparation.trim(),
    handover: d.handover as Handover,
    cookedAt: d.cookedAt,
    arrivalTime: d.arrivalTime,
    donorPhoneNote: d.donorPhoneNote.trim(),
    safetyAcknowledged: true,
    status: 'pending',
    handoverCode: null,
    history: [{ status: 'pending', at, by: 'donor' }],
    createdAt: at,
    isDemo: false,
  }
  return { state: { ...state, contributions: [c, ...state.contributions] }, id }
}

export function closeRequest(state: AppState, requestId: string, orgId: string): AppState {
  return {
    ...state,
    requests: state.requests.map((r) => (r.id === requestId && r.orgId === orgId ? { ...r, closed: true } : r)),
  }
}

/** Coordination details are private: only the owning org and donors with an accepted/completed contribution. */
export function canSeeCoordination(state: AppState, req: MealRequest, role: Role | null, actorId: string | null): boolean {
  if (!role || !actorId) return false
  if (role === 'organization') return req.orgId === actorId
  return state.contributions.some(
    (c) => c.requestId === req.id && c.donorId === actorId && (c.status === 'accepted' || c.status === 'completed'),
  )
}

/** Minutes between cooking and handover; WHO guidance: cooked food shouldn't sit at room temperature for more than 2 hours. */
export function minutesBetween(a: string, b: string): number {
  const [ah, am] = a.split(':').map(Number)
  const [bh, bm] = b.split(':').map(Number)
  return bh * 60 + bm - (ah * 60 + am)
}
export function exceedsTwoHours(cookedAt: string, arrivalTime: string): boolean {
  return !!cookedAt && !!arrivalTime && minutesBetween(cookedAt, arrivalTime) > 120
}
