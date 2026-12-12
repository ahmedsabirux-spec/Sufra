// Sufra domain logic v2 — pure functions, no React, no storage. Every mutation validates against the state it is given,
// so the simulated server (api.ts) can re-run it against the freshest data to catch conflicting updates.
import type {
  AppState,
  Contribution,
  ContributionEvent,
  ContributionStatus,
  Handover,
  Issue,
  MealRequest,
  MealType,
  Role,
  Storage,
  VolunteerTask,
} from './types.ts'

export class DomainError extends Error {
  code: string
  constructor(message: string, code = 'invalid') {
    super(message)
    this.code = code
  }
}

export const nowIso = () => new Date().toISOString()
const uid = (p: string) => p + '_' + Math.random().toString(36).slice(2, 9)
const code4 = () => String(Math.floor(1000 + Math.random() * 9000))

export function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
export function minutesBetween(a: string, b: string): number {
  return minutesOf(b) - minutesOf(a)
}

// ---------------------------------------------------------------- Quantities

/** Meals a contribution currently holds against its request's capacity. */
export function heldQuantity(c: Contribution): number {
  if (c.status === 'pending' || c.status === 'clarification' || c.status === 'accepted') return c.quantity
  if (c.status === 'completed') return c.receivedQuantity ?? c.quantity // partial receipt releases the rest
  return 0
}

export type RequestStatus =
  | 'held' // organization not verified — not public
  | 'open'
  | 'fully-pledged'
  | 'fulfilled' // accepted + delivered cover the need
  | 'delivered'
  | 'closed'
  | 'cancelled'
  | 'expired'

export interface RequestProgress {
  needed: number
  delivered: number
  accepted: number
  awaitingReview: number
  remaining: number
  committed: number
  contributionCount: number
  status: RequestStatus
  urgent: boolean // open, still needs meals, and is today/tomorrow
  overdueHandovers: number // accepted but the handover date has passed
}

export function contributionsFor(state: AppState, requestId: string): Contribution[] {
  return state.contributions.filter((c) => c.requestId === requestId)
}

const sum = (list: Contribution[], pick: (c: Contribution) => number) => list.reduce((n, c) => n + pick(c), 0)

export function orgOf(state: AppState, req: MealRequest) {
  return state.organizations.find((o) => o.id === req.orgId)!
}

export function progressOf(state: AppState, req: MealRequest, today: string): RequestProgress {
  const list = contributionsFor(state, req.id)
  const delivered = sum(list.filter((c) => c.status === 'completed'), (c) => c.receivedQuantity ?? c.quantity)
  const accepted = sum(list.filter((c) => c.status === 'accepted'), (c) => c.quantity)
  const awaitingReview = sum(list.filter((c) => c.status === 'pending' || c.status === 'clarification'), (c) => c.quantity)
  const committed = delivered + accepted + awaitingReview
  const live = list.filter((c) => !['declined', 'cancelled'].includes(c.status))
  let status: RequestStatus
  const org = orgOf(state, req)
  if (req.state === 'cancelled') status = 'cancelled'
  else if (delivered >= req.mealsNeeded) status = 'delivered'
  else if (req.state === 'closed') status = 'closed'
  else if (req.date < today) status = 'expired'
  else if (org.verification !== 'verified') status = 'held'
  else if (delivered + accepted >= req.mealsNeeded) status = 'fulfilled'
  else if (committed >= req.mealsNeeded) status = 'fully-pledged'
  else status = 'open'
  const open = status === 'open'
  const remaining = open ? Math.max(0, req.mealsNeeded - committed) : 0
  const soon = req.date <= addDaysIso(today, 1)
  return {
    needed: req.mealsNeeded,
    delivered,
    accepted,
    awaitingReview,
    remaining,
    committed,
    contributionCount: live.length,
    status,
    urgent: open && soon && remaining > 0,
    overdueHandovers: list.filter((c) => c.status === 'accepted' && req.date < today).length,
  }
}

export function addDaysIso(iso: string, days: number): string {
  const d = new Date(iso + 'T00:00:00')
  d.setDate(d.getDate() + days)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function isPublic(state: AppState, req: MealRequest): boolean {
  return orgOf(state, req).verification === 'verified'
}

export function isOpenForPledges(state: AppState, req: MealRequest, today: string): boolean {
  return progressOf(state, req, today).status === 'open'
}

// ---------------------------------------------------------------- Impact

export interface Impact {
  mealsPledged: number
  mealsAccepted: number
  mealsDelivered: number
  completedContributions: number
  activeOrganizations: number
  contributors: number
  partialDeliveries: number
}

export function impactOf(state: AppState, filter?: (c: Contribution) => boolean): Impact {
  const list = filter ? state.contributions.filter(filter) : state.contributions
  const completed = list.filter((c) => c.status === 'completed')
  return {
    mealsPledged: sum(list.filter((c) => ['pending', 'clarification', 'accepted', 'completed'].includes(c.status)), (c) => c.quantity),
    mealsAccepted: sum(list.filter((c) => c.status === 'accepted' || c.status === 'completed'), (c) => c.quantity),
    mealsDelivered: sum(completed, (c) => c.receivedQuantity ?? c.quantity),
    completedContributions: completed.length,
    activeOrganizations: new Set(state.requests.filter((r) => r.state === 'active').map((r) => r.orgId)).size,
    contributors: new Set(completed.map((c) => c.donorId)).size,
    partialDeliveries: completed.filter((c) => (c.receivedQuantity ?? c.quantity) < c.quantity).length,
  }
}

// ---------------------------------------------------------------- Contribution transitions

export type ContributionAction =
  | 'accept'
  | 'decline'
  | 'clarify'
  | 'reply'
  | 'message'
  | 'cancel'
  | 'complete'
  | 'not-received'
  | 'reschedule'

const RULES: Record<ContributionAction, { from: ContributionStatus[]; by: Role[] }> = {
  accept: { from: ['pending', 'clarification'], by: ['organization'] },
  decline: { from: ['pending', 'clarification'], by: ['organization'] },
  clarify: { from: ['pending'], by: ['organization'] },
  reply: { from: ['clarification'], by: ['donor'] },
  message: { from: ['pending', 'clarification', 'accepted'], by: ['donor', 'organization'] },
  cancel: { from: ['pending', 'clarification', 'accepted'], by: ['donor', 'organization'] },
  complete: { from: ['accepted'], by: ['organization'] },
  'not-received': { from: ['accepted'], by: ['organization'] },
  reschedule: { from: ['accepted', 'pending'], by: ['donor'] },
}

export function canDo(c: Contribution, action: ContributionAction, role: Role): boolean {
  const r = RULES[action]
  return r.from.includes(c.status) && r.by.includes(role)
}

export const MAX_CODE_ATTEMPTS = 5

export interface ActOpts {
  note?: string
  code?: string
  receivedQuantity?: number
  arrivalTime?: string
}

export function act(state: AppState, contributionId: string, action: ContributionAction, role: Role, opts: ActOpts = {}): AppState {
  const c = state.contributions.find((x) => x.id === contributionId)
  if (!c) throw new DomainError('This contribution no longer exists.', 'not-found')
  if (!canDo(c, action, role)) {
    throw new DomainError(`This contribution is now “${STATUS_WORD[c.status]}”, so that action isn’t available. The page has been refreshed.`, 'stale')
  }
  const req = state.requests.find((r) => r.id === c.requestId)!
  const note = opts.note?.trim() || undefined
  let next: Contribution = { ...c }
  let event: ContributionEvent

  switch (action) {
    case 'clarify':
    case 'reply':
    case 'message':
      if (!note) throw new DomainError(action === 'clarify' ? 'Write your question for the donor.' : 'Write a message first.')
      next.status = action === 'clarify' ? 'clarification' : action === 'reply' ? 'pending' : c.status
      event = { kind: action === 'message' ? 'message' : 'status', status: next.status, at: nowIso(), by: role, note }
      break
    case 'decline':
      if (!note) throw new DomainError('Tell the donor why, so they can offer something else.')
      next.status = 'declined'
      event = { kind: 'status', status: 'declined', at: nowIso(), by: role, note }
      break
    case 'cancel':
      if (c.status === 'accepted' && !note) throw new DomainError('This was already accepted — add a short reason so the other side can plan.')
      next.status = 'cancelled'
      event = { kind: 'status', status: 'cancelled', at: nowIso(), by: role, note }
      break
    case 'accept':
      next.status = 'accepted'
      next.handoverCode = code4()
      event = { kind: 'status', status: 'accepted', at: nowIso(), by: role, note }
      break
    case 'reschedule': {
      const t = opts.arrivalTime
      if (!t) throw new DomainError('Choose the new handover time.')
      const outside = t < req.windowStart || t > req.windowEnd
      if (outside && !note) throw new DomainError('That’s outside the organization’s window — add a note so they can decide.')
      next.arrivalTime = t
      event = { kind: 'reschedule', status: c.status, at: nowIso(), by: role, note: `New handover time ${t}${outside ? ' (outside the requested window)' : ''}${note ? ` — ${note}` : ''}` }
      break
    }
    case 'complete': {
      if (!opts.code || opts.code.trim().length !== 4) throw new DomainError('Enter the 4-digit code from the donor’s Sufra screen.')
      if (c.codeAttempts >= MAX_CODE_ATTEMPTS) {
        throw new DomainError('Too many incorrect codes. Ask the donor to reopen their contribution page, or report a problem.', 'locked')
      }
      if (opts.code.trim() !== c.handoverCode) {
        const attempts = c.codeAttempts + 1
        const failed: Contribution = {
          ...c,
          codeAttempts: attempts,
          history: [...c.history, { kind: 'code-failed', status: c.status, at: nowIso(), by: role, note: `Incorrect handover code (attempt ${attempts} of ${MAX_CODE_ATTEMPTS})` }],
        }
        const err = new DomainError(
          attempts >= MAX_CODE_ATTEMPTS
            ? 'That code is wrong and confirmation is now locked. Report a problem so the Sufra team can help.'
            : `That code doesn’t match. ${MAX_CODE_ATTEMPTS - attempts} attempt${MAX_CODE_ATTEMPTS - attempts === 1 ? '' : 's'} left.`,
          'bad-code',
        ) as DomainError & { state?: AppState }
        err.state = replaceContribution(state, failed)
        throw err
      }
      const q = opts.receivedQuantity ?? c.quantity
      if (!Number.isInteger(q) || q < 1) throw new DomainError('Received quantity must be at least 1. If nothing arrived, use “Food didn’t arrive”.')
      if (q > c.quantity) throw new DomainError(`You can’t receive more than the ${c.quantity} meals pledged.`)
      if (q < c.quantity && !note) throw new DomainError('Add a note about the shortfall (e.g. “10 boxes damaged in transit”).')
      next.status = 'completed'
      next.receivedQuantity = q
      event = {
        kind: 'status',
        status: 'completed',
        at: nowIso(),
        by: role,
        note: q < c.quantity ? `Received ${q} of ${c.quantity}. ${note}` : note,
      }
      break
    }
    case 'not-received':
      if (!note) throw new DomainError('Add what happened (e.g. “Donor didn’t arrive by 6 PM”).')
      next.status = 'not_received'
      event = { kind: 'status', status: 'not_received', at: nowIso(), by: role, note }
      break
  }
  next = { ...next, history: [...c.history, event!] }
  let s = replaceContribution(state, next)
  // Closing the loop: cancel any open volunteer task for a contribution that is no longer active.
  if (['declined', 'cancelled', 'not_received', 'completed'].includes(next.status)) {
    s = {
      ...s,
      tasks: s.tasks.map((t) =>
        t.contributionId === c.id && (t.status === 'open' || t.status === 'assigned')
          ? { ...t, status: 'cancelled', history: [...t.history, { at: nowIso(), status: 'cancelled', by: role, note: 'Contribution closed' }] }
          : t,
      ),
    }
  }
  return s
}

function replaceContribution(state: AppState, c: Contribution): AppState {
  return { ...state, contributions: state.contributions.map((x) => (x.id === c.id ? c : x)) }
}

export const STATUS_WORD: Record<ContributionStatus, string> = {
  pending: 'Awaiting review',
  clarification: 'Question asked',
  accepted: 'Accepted',
  declined: 'Declined',
  cancelled: 'Cancelled',
  completed: 'Received',
  not_received: 'Not received',
}

// ---------------------------------------------------------------- Requests

export const DIETARY = ['Halal', 'Vegetarian', 'Nut-free', 'Low spice', 'Soft food (elderly)'] as const
export const PACKAGING = ['Individually packed', 'Include dates & water', 'Sealed water', 'Disposable cutlery', 'Bulk containers OK'] as const

export interface RequestDraft {
  title: string
  mealType: MealType | ''
  mealsNeeded: string
  dietary: string[]
  packaging: string[]
  notes: string
  date: string
  windowStart: string
  windowEnd: string
  handover: Handover | ''
  area: string
  coordination: string
}

export type Errors<T> = Partial<Record<keyof T, string>>

export const REQUEST_STEPS: { key: string; title: string; fields: (keyof RequestDraft)[] }[] = [
  { key: 'need', title: 'The need', fields: ['title', 'mealType', 'mealsNeeded'] },
  { key: 'requirements', title: 'Requirements', fields: ['dietary', 'packaging', 'notes'] },
  { key: 'when', title: 'When', fields: ['date', 'windowStart', 'windowEnd'] },
  { key: 'where', title: 'Where', fields: ['area', 'handover', 'coordination'] },
]

export function validateRequest(d: RequestDraft, today: string, opts: { minQuantity?: number } = {}): Errors<RequestDraft> {
  const e: Errors<RequestDraft> = {}
  const n = Number(d.mealsNeeded)
  if (d.title.trim().length < 8) e.title = 'Use a clear title donors will recognise (at least 8 characters).'
  if (!d.mealType) e.mealType = 'Choose the type of meal.'
  if (!d.mealsNeeded.trim()) e.mealsNeeded = 'Enter how many meals you need.'
  else if (!Number.isInteger(n) || n < 1) e.mealsNeeded = 'Enter a whole number, 1 or more.'
  else if (n > 5000) e.mealsNeeded = 'Over 5,000 meals? Split it into several requests so donors can plan.'
  else if (opts.minQuantity && n < opts.minQuantity)
    e.mealsNeeded = `At least ${opts.minQuantity} meals are already accepted or delivered, so the need can’t go below that.`
  if (d.dietary.length === 0) e.dietary = 'Choose at least one dietary requirement (Halal is the usual default).'
  if (!d.date) e.date = 'Choose the date.'
  else if (d.date < today) e.date = 'The date can’t be in the past.'
  if (!d.windowStart) e.windowStart = 'Set when handovers can start.'
  if (!d.windowEnd) e.windowEnd = 'Set when handovers must finish.'
  else if (d.windowStart && minutesBetween(d.windowStart, d.windowEnd) < 30) e.windowEnd = 'Allow at least 30 minutes for handovers.'
  if (d.area.trim().length < 3) e.area = 'Add a sector or neighbourhood, e.g. “G-9, Islamabad”.'
  else if (/\b(house|street|st\.|road no|plot|flat)\s*\d/i.test(d.area)) e.area = 'This is public — use a general area, not a street address.'
  if (!d.handover) e.handover = 'Choose how food reaches you.'
  if (d.coordination.trim().length < 15) e.coordination = 'Add instructions for accepted donors (gate, contact person, timing).'
  return e
}

export function stepErrors(e: Errors<RequestDraft>, step: number) {
  return REQUEST_STEPS[step].fields.filter((f) => e[f])
}

export function createRequest(state: AppState, orgId: string, d: RequestDraft, today: string): { state: AppState; id: string } {
  const org = state.organizations.find((o) => o.id === orgId)
  if (!org) throw new DomainError('Organization not found.')
  if (org.verification === 'declined') throw new DomainError('Your verification was declined, so you can’t publish requests. Contact the Sufra team to appeal.', 'forbidden')
  const errs = validateRequest(d, today)
  if (Object.keys(errs).length) throw new DomainError(Object.values(errs)[0] as string)
  const at = nowIso()
  const id = uid('req')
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
    dietary: d.dietary,
    packaging: d.packaging,
    notes: d.notes.trim(),
    coordination: d.coordination.trim(),
    state: 'active',
    createdAt: at,
    updatedAt: at,
    events: [{ at, kind: 'created' }],
    isDemo: false,
  }
  return { state: { ...state, requests: [req, ...state.requests] }, id }
}

export function draftFromRequest(r: MealRequest): RequestDraft {
  return {
    title: r.title,
    mealType: r.mealType,
    mealsNeeded: String(r.mealsNeeded),
    dietary: r.dietary,
    packaging: r.packaging,
    notes: r.notes,
    date: r.date,
    windowStart: r.windowStart,
    windowEnd: r.windowEnd,
    handover: r.handover,
    area: r.area,
    coordination: r.coordination,
  }
}

/** Edit a published request. Quantity can't drop below meals already accepted/delivered, nor below
 * pledges still awaiting review (decline those first) — so nobody's pledge silently disappears. */
export function updateRequest(state: AppState, requestId: string, orgId: string, d: RequestDraft, today: string): AppState {
  const req = state.requests.find((r) => r.id === requestId && r.orgId === orgId)
  if (!req) throw new DomainError('Request not found.', 'not-found')
  if (req.state !== 'active') throw new DomainError('Closed or cancelled requests can’t be edited.')
  const p = progressOf(state, req, today)
  const firm = p.delivered + p.accepted
  const errs = validateRequest({ ...d, date: d.date < today && d.date === req.date ? today : d.date }, today, { minQuantity: firm })
  if (Object.keys(errs).length) throw new DomainError(Object.values(errs)[0] as string)
  const n = Number(d.mealsNeeded)
  if (n < p.committed) {
    throw new DomainError(
      `${p.committed - firm} meals are pledged and awaiting your review. Accept or decline them before reducing the need below ${p.committed}.`,
    )
  }
  const at = nowIso()
  const events = [...req.events]
  if (n !== req.mealsNeeded) events.push({ at, kind: 'quantity', note: `Meals needed changed from ${req.mealsNeeded} to ${n}` })
  const materially = n !== req.mealsNeeded || d.date !== req.date || d.windowStart !== req.windowStart || d.windowEnd !== req.windowEnd || d.handover !== req.handover || d.dietary.join() !== req.dietary.join()
  events.push({ at, kind: 'edited' })
  const updated: MealRequest = {
    ...req,
    title: d.title.trim(),
    mealType: d.mealType as MealType,
    mealsNeeded: n,
    date: d.date,
    windowStart: d.windowStart,
    windowEnd: d.windowEnd,
    handover: d.handover as Handover,
    area: d.area.trim(),
    dietary: d.dietary,
    packaging: d.packaging,
    notes: d.notes.trim(),
    coordination: d.coordination.trim(),
    updatedAt: at,
    events,
  }
  let s: AppState = { ...state, requests: state.requests.map((r) => (r.id === req.id ? updated : r)) }
  if (materially) {
    // Tell every donor with a live pledge that the request changed after they pledged.
    s = {
      ...s,
      contributions: s.contributions.map((c) =>
        c.requestId === req.id && ['pending', 'clarification', 'accepted'].includes(c.status)
          ? {
              ...c,
              requestChangedSincePledge: true,
              history: [...c.history, { kind: 'request-changed', status: c.status, at, by: 'organization', note: 'The organization updated this request after you pledged. Check the date, time and requirements.' }],
            }
          : c,
      ),
    }
  }
  return s
}

export function closeRequest(state: AppState, requestId: string, orgId: string, note?: string): AppState {
  const req = state.requests.find((r) => r.id === requestId && r.orgId === orgId)
  if (!req) throw new DomainError('Request not found.', 'not-found')
  if (req.state !== 'active') throw new DomainError('This request is already closed.')
  const at = nowIso()
  return {
    ...state,
    requests: state.requests.map((r) =>
      r.id === req.id ? { ...r, state: 'closed', stateNote: note, updatedAt: at, events: [...r.events, { at, kind: 'closed', note }] } : r,
    ),
  }
}

/** Cancelling a request withdraws every live pledge with the organization's reason. Delivered meals stay counted. */
export function cancelRequest(state: AppState, requestId: string, orgId: string, reason: string): AppState {
  if (reason.trim().length < 5) throw new DomainError('Give donors a reason — they may already be cooking.')
  const req = state.requests.find((r) => r.id === requestId && r.orgId === orgId)
  if (!req) throw new DomainError('Request not found.', 'not-found')
  if (req.state === 'cancelled') throw new DomainError('This request is already cancelled.')
  const at = nowIso()
  let s: AppState = {
    ...state,
    requests: state.requests.map((r) =>
      r.id === req.id ? { ...r, state: 'cancelled', stateNote: reason.trim(), updatedAt: at, events: [...r.events, { at, kind: 'cancelled', note: reason.trim() }] } : r,
    ),
  }
  for (const c of s.contributions.filter((x) => x.requestId === req.id && ['pending', 'clarification', 'accepted'].includes(x.status))) {
    s = act(s, c.id, 'cancel', 'organization', { note: `Request cancelled: ${reason.trim()}` })
  }
  return s
}

// ---------------------------------------------------------------- Contribution creation

export const ALLERGENS = ['Nuts', 'Dairy', 'Egg', 'Wheat / gluten', 'Sesame', 'Fish', 'Soy'] as const
export const NONE_DECLARED = 'None of these'
export const STORAGE: Storage[] = ['Kept hot (above 60°C)', 'Chilled (below 5°C)', 'Sealed, shelf-stable', 'Room temperature']

export interface ContributionDraft {
  quantity: string
  foodDescription: string
  allergens: string[]
  storage: Storage | ''
  preparation: string
  meetsRequirements: '' | 'yes' | 'no'
  requirementNote: string
  handover: Handover | ''
  cookedAt: string
  arrivalTime: string
  donorNote: string
  safetyAcknowledged: boolean
}

export const CONTRIBUTION_STEPS: { title: string; fields: (keyof ContributionDraft)[] }[] = [
  { title: 'Quantity', fields: ['quantity'] },
  { title: 'Food', fields: ['foodDescription', 'allergens', 'meetsRequirements', 'requirementNote'] },
  { title: 'Handover', fields: ['handover', 'cookedAt', 'arrivalTime', 'storage', 'preparation'] },
  { title: 'Safety', fields: ['safetyAcknowledged'] },
]

export interface SafetyWarning {
  level: 'warn' | 'stop'
  text: string
}

/** Actionable food-safety guidance based on WHO Five Keys. Sufra warns; it never certifies. */
export function safetyWarnings(d: Pick<ContributionDraft, 'cookedAt' | 'arrivalTime' | 'storage'>, mealType: MealType): SafetyWarning[] {
  const w: SafetyWarning[] = []
  const cooked = mealType === 'Packed iftar box' || mealType === 'Hot meal (bulk)'
  if (d.cookedAt && d.arrivalTime) {
    const gap = minutesBetween(d.cookedAt, d.arrivalTime)
    if (gap > 120 && cooked && d.storage === 'Room temperature')
      w.push({ level: 'stop', text: `Cooked food would sit at room temperature for ${Math.round(gap / 6) / 10} hours. WHO guidance is under 2 hours — keep it hot (above 60°C) or chilled (below 5°C), or cook later.` })
    else if (gap > 240 && cooked)
      w.push({ level: 'warn', text: 'Cooking more than 4 hours before handover. Make sure it stays hot or chilled the whole time and is reheated thoroughly if chilled.' })
  }
  if (cooked && d.storage === 'Sealed, shelf-stable') w.push({ level: 'warn', text: 'Cooked meals aren’t shelf-stable. Choose hot or chilled storage.' })
  return w
}

export function validateContribution(state: AppState, req: MealRequest, d: ContributionDraft, today: string): Errors<ContributionDraft> {
  const e: Errors<ContributionDraft> = {}
  const p = progressOf(state, req, today)
  const q = Number(d.quantity)
  if (p.status !== 'open') e.quantity = p.status === 'fully-pledged' || p.status === 'fulfilled' ? 'This request is already fully pledged.' : 'This request is no longer accepting pledges.'
  else if (!d.quantity.trim()) e.quantity = 'Enter how many meals you can give.'
  else if (!Number.isInteger(q) || q < 1) e.quantity = 'Enter a whole number of meals, 1 or more.'
  else if (q > p.remaining) e.quantity = `Only ${p.remaining} meals are still needed — enter ${p.remaining} or fewer.`
  if (d.foodDescription.trim().length < 12) e.foodDescription = 'Describe the food clearly, e.g. “Chicken biryani boxes with raita and 3 dates”.'
  if (d.allergens.length === 0) e.allergens = `Tick any allergens, or “${NONE_DECLARED}”.`
  if (!d.meetsRequirements) e.meetsRequirements = 'Confirm whether you can meet the organization’s requirements.'
  else if (d.meetsRequirements === 'no' && d.requirementNote.trim().length < 5) e.requirementNote = 'Explain what’s different so the organization can decide.'
  if (!d.handover) e.handover = 'Choose how the food will be handed over.'
  else if (req.handover !== 'Either' && d.handover !== req.handover) e.handover = `This organization asked for: ${req.handover}.`
  if (!d.arrivalTime) e.arrivalTime = 'Choose a handover time.'
  else if (d.arrivalTime < req.windowStart || d.arrivalTime > req.windowEnd) e.arrivalTime = `Choose a time between ${req.windowStart} and ${req.windowEnd}.`
  if (!d.cookedAt) e.cookedAt = 'Enter roughly when it will be cooked or packed.'
  else if (d.arrivalTime && d.cookedAt > d.arrivalTime) e.cookedAt = 'Cooking time must be before the handover time.'
  if (!d.storage) e.storage = 'Choose how the food will be kept until handover.'
  else if (safetyWarnings(d, req.mealType).some((w) => w.level === 'stop')) e.storage = 'Change the storage or timing — see the food-safety warning.'
  if (!d.safetyAcknowledged) e.safetyAcknowledged = 'Please confirm the food-handling commitments.'
  return e
}

export function createContribution(
  state: AppState,
  requestId: string,
  donorId: string,
  d: ContributionDraft,
  today: string,
): { state: AppState; id: string } {
  const req = state.requests.find((r) => r.id === requestId)
  if (!req) throw new DomainError('This request no longer exists.', 'not-found')
  const errs = validateContribution(state, req, d, today)
  if (errs.quantity && Number(d.quantity) > 0) {
    // Most likely cause: another donor pledged between page load and submit.
    throw new DomainError(errs.quantity, 'conflict')
  }
  if (Object.keys(errs).length) throw new DomainError(Object.values(errs)[0] as string)
  const id = uid('con')
  const at = nowIso()
  const c: Contribution = {
    id,
    requestId,
    donorId,
    quantity: Number(d.quantity),
    receivedQuantity: null,
    foodDescription: d.foodDescription.trim(),
    allergens: d.allergens,
    storage: d.storage as Storage,
    preparation: d.preparation.trim(),
    meetsRequirements: d.meetsRequirements === 'yes',
    requirementNote: d.requirementNote.trim(),
    handover: d.handover as Handover,
    cookedAt: d.cookedAt,
    arrivalTime: d.arrivalTime,
    donorNote: d.donorNote.trim(),
    safetyAcknowledged: true,
    status: 'pending',
    handoverCode: null,
    codeAttempts: 0,
    history: [{ kind: 'status', status: 'pending', at, by: 'donor' }],
    createdAt: at,
    requestChangedSincePledge: false,
    isDemo: false,
  }
  return { state: { ...state, contributions: [c, ...state.contributions] }, id }
}

// ---------------------------------------------------------------- Privacy

/** Exact handover instructions: owning org, donors with an accepted/received contribution, assigned volunteers. */
export function canSeeCoordination(state: AppState, req: MealRequest, role: Role | null, actorId: string | null): boolean {
  if (!role || !actorId) return false
  if (role === 'admin') return true
  if (role === 'organization') return req.orgId === actorId
  if (role === 'volunteer')
    return state.tasks.some((t) => t.requestId === req.id && t.volunteerId === actorId && ['assigned', 'picked_up', 'dropped_off'].includes(t.status))
  return state.contributions.some((c) => c.requestId === req.id && c.donorId === actorId && (c.status === 'accepted' || c.status === 'completed'))
}

// ---------------------------------------------------------------- Volunteers

export function createTask(state: AppState, contributionId: string, orgId: string, instructions: string): AppState {
  const c = state.contributions.find((x) => x.id === contributionId)
  if (!c) throw new DomainError('Contribution not found.', 'not-found')
  const req = state.requests.find((r) => r.id === c.requestId)!
  if (req.orgId !== orgId) throw new DomainError('Only the receiving organization can request a volunteer.', 'forbidden')
  if (c.status !== 'accepted') throw new DomainError('Accept the contribution before requesting a volunteer.')
  if (c.handover !== 'Organization collects') throw new DomainError('The donor is dropping this off — no collection needed.')
  if (state.tasks.some((t) => t.contributionId === c.id && t.status !== 'cancelled')) throw new DomainError('A volunteer task already exists for this contribution.')
  if (instructions.trim().length < 10) throw new DomainError('Add pickup instructions for the volunteer.')
  const donor = state.donors.find((d) => d.id === c.donorId)!
  const t: VolunteerTask = {
    id: uid('task'),
    contributionId: c.id,
    requestId: req.id,
    orgId,
    volunteerId: null,
    status: 'open',
    pickupArea: donor.area,
    dropArea: req.area,
    date: req.date,
    pickupTime: c.arrivalTime,
    instructions: instructions.trim(),
    history: [{ at: nowIso(), status: 'open', by: 'organization' }],
    isDemo: false,
  }
  return { ...state, tasks: [t, ...state.tasks] }
}

export type TaskAction = 'accept' | 'withdraw' | 'picked-up' | 'dropped-off' | 'release' | 'cancel'

export function taskAct(state: AppState, taskId: string, action: TaskAction, role: Role, actorId: string, note?: string): AppState {
  const t = state.tasks.find((x) => x.id === taskId)
  if (!t) throw new DomainError('Task not found.', 'not-found')
  const mine = t.volunteerId === actorId
  const ownerOrg = role === 'organization' && t.orgId === actorId
  let status = t.status
  let volunteerId = t.volunteerId
  const bad = () => new DomainError('This task has changed — refresh and try again.', 'stale')
  switch (action) {
    case 'accept':
      if (role !== 'volunteer') throw bad()
      if (t.status !== 'open') throw new DomainError('Another volunteer just took this task.', 'conflict')
      if (!state.volunteers.find((v) => v.id === actorId)?.memberships?.some((m) => m.orgId === t.orgId && m.status === 'approved'))
        throw new DomainError('Only volunteers approved by this organization can take its tasks.')
      status = 'assigned'
      volunteerId = actorId
      break
    case 'withdraw':
      if (role !== 'volunteer' || !mine || t.status !== 'assigned') throw bad()
      status = 'open'
      volunteerId = null
      break
    case 'picked-up':
      if (role !== 'volunteer' || !mine || t.status !== 'assigned') throw bad()
      status = 'picked_up'
      break
    case 'dropped-off':
      if (role !== 'volunteer' || !mine || t.status !== 'picked_up') throw bad()
      status = 'dropped_off'
      break
    case 'release': // org: volunteer no-show → reopen
      if (!ownerOrg || t.status !== 'assigned') throw bad()
      if (!note?.trim()) throw new DomainError('Add a note (e.g. “Volunteer didn’t respond by 4 PM”).')
      status = 'open'
      volunteerId = null
      break
    case 'cancel':
      if (!ownerOrg || !['open', 'assigned'].includes(t.status)) throw bad()
      status = 'cancelled'
      break
  }
  const updated: VolunteerTask = { ...t, status, volunteerId, history: [...t.history, { at: nowIso(), status, by: role, note: note?.trim() || undefined }] }
  let s: AppState = { ...state, tasks: state.tasks.map((x) => (x.id === t.id ? updated : x)) }
  // Mirror volunteer progress onto the contribution's timeline so donor and org see it.
  const label: Partial<Record<TaskAction, string>> = {
    accept: 'A volunteer will collect this food',
    withdraw: 'The volunteer withdrew — the organization is finding another',
    'picked-up': 'Volunteer collected the food',
    'dropped-off': 'Volunteer dropped the food at the organization',
    release: 'Volunteer didn’t show — task reopened',
  }
  if (label[action]) {
    s = {
      ...s,
      contributions: s.contributions.map((c) =>
        c.id === t.contributionId ? { ...c, history: [...c.history, { kind: 'volunteer', status: c.status, at: nowIso(), by: role, note: label[action] }] } : c,
      ),
    }
  }
  return s
}

// ---------------------------------------------------------------- Issues & verification (admin)

export function raiseIssue(state: AppState, contributionId: string, role: Role, kind: Issue['kind'], note: string): AppState {
  if (note.trim().length < 10) throw new DomainError('Describe what happened in a sentence or two.')
  const c = state.contributions.find((x) => x.id === contributionId)
  if (!c) throw new DomainError('Contribution not found.', 'not-found')
  if (state.issues.some((i) => i.contributionId === c.id && !i.resolved && i.raisedBy === role)) throw new DomainError('You already reported a problem for this contribution. The Sufra team will follow up.')
  const i: Issue = { id: uid('iss'), contributionId: c.id, raisedBy: role, kind, note: note.trim(), at: nowIso(), resolved: false }
  return {
    ...state,
    issues: [i, ...state.issues],
    contributions: state.contributions.map((x) =>
      x.id === c.id ? { ...x, history: [...x.history, { kind: 'issue', status: x.status, at: i.at, by: role, note: `Reported: ${kind}` }] } : x,
    ),
  }
}

export function resolveIssue(state: AppState, issueId: string, resolution: string): AppState {
  if (resolution.trim().length < 5) throw new DomainError('Add a short resolution note.')
  const i = state.issues.find((x) => x.id === issueId)
  if (!i || i.resolved) throw new DomainError('This issue is already resolved.', 'stale')
  return { ...state, issues: state.issues.map((x) => (x.id === issueId ? { ...x, resolved: true, resolution: resolution.trim() } : x)) }
}

export function setVerification(state: AppState, orgId: string, decision: 'verified' | 'declined', note: string): AppState {
  const o = state.organizations.find((x) => x.id === orgId)
  if (!o) throw new DomainError('Organization not found.', 'not-found')
  if (o.verification !== 'pending') throw new DomainError('This organization has already been reviewed.', 'stale')
  if (decision === 'declined' && note.trim().length < 10) throw new DomainError('Explain why, so the organization can fix it.')
  return {
    ...state,
    organizations: state.organizations.map((x) =>
      x.id === orgId
        ? { ...x, verification: decision, verifiedNote: decision === 'verified' ? `Verified by the Sufra team. ${note.trim()}`.trim() : note.trim() }
        : x,
    ),
  }
}
