// Domain + simulated-backend checks for Sufra v2. Run: npm test
import assert from 'node:assert/strict'
import { seedState, addDays, todayIso } from '../src/lib/seed.ts'
import {
  act,
  cancelRequest,
  canSeeCoordination,
  createContribution,
  createRequest,
  createTask,
  DomainError,
  impactOf,
  isPublic,
  MAX_CODE_ATTEMPTS,
  progressOf,
  raiseIssue,
  safetyWarnings,
  setVerification,
  taskAct,
  updateRequest,
  validateContribution,
  draftFromRequest,
  type ContributionDraft,
} from '../src/lib/domain.ts'
import { login, registerDonor, registerOrganization, registerVolunteer, decideMembership, applyToOrg, validateOrg } from '../src/lib/accounts.ts'
import { DEMO_LOGINS, DEMO_PASSWORD } from '../src/lib/seed.ts'
import { mutate, newKey, resetServer, setNetwork, NetworkError, serverState } from '../src/lib/api.ts'
import type { AppState } from '../src/lib/types.ts'
import { isFounder, setAccountPaused, changeVerification, takeDownRequest, founderDecideMembership, addTeamMember } from '../src/lib/founder.ts'

const today = todayIso()
let passed = 0
const ok = async (name: string, fn: () => void | Promise<void>) => {
  await fn()
  passed++
  console.log('  ✓ ' + name)
}
const throwsCode = (fn: () => unknown, code?: string | RegExp) =>
  assert.throws(fn, (e: unknown) => e instanceof DomainError && (!code || (typeof code === 'string' ? e.code === code : code.test(e.message))))

let s: AppState = seedState()
const base = impactOf(s)

const draft = (q: string, over: Partial<ContributionDraft> = {}): ContributionDraft => ({
  quantity: q,
  foodDescription: 'Chicken biryani boxes with 3 dates',
  allergens: ['None of these'],
  storage: 'Kept hot (above 60°C)',
  preparation: 'Cooked at 3pm, kept in insulated carriers',
  meetsRequirements: 'yes',
  requirementNote: '',
  handover: 'Donor drops off',
  cookedAt: '15:00',
  arrivalTime: '17:00',
  donorNote: '',
  safetyAcknowledged: true,
  ...over,
})

console.log('Main scenario (brief, phase 11)')
const created = createRequest(
  s,
  'org_alnoor',
  {
    title: 'Community Iftar — 200 meals for Friday',
    mealType: 'Packed iftar box',
    mealsNeeded: '200',
    dietary: ['Halal'],
    packaging: ['Individually packed'],
    notes: '',
    date: addDays(2),
    windowStart: '16:30',
    windowEnd: '18:00',
    handover: 'Either',
    area: 'G-9, Islamabad',
    coordination: 'Side gate on the service road, ask for Br. Hamza.',
  },
  today,
)
s = created.state
const R = created.id
const req = () => s.requests.find((r) => r.id === R)!
const P = () => progressOf(s, req(), today)

await ok('1. org creates a 200-meal requirement (open, 200 remaining)', () => {
  assert.equal(P().status, 'open')
  assert.equal(P().remaining, 200)
})
const c1 = createContribution(s, R, 'don_ayesha', draft('50'), today)
s = c1.state
await ok('2. donor contributes 50 → 150 remaining, 50 awaiting review', () => assert.deepEqual([P().remaining, P().awaitingReview], [150, 50]))
s = act(s, c1.id, 'accept', 'organization')
await ok('3. org accepts → 50 accepted, handover code issued', () => {
  assert.equal(P().accepted, 50)
  assert.match(s.contributions.find((c) => c.id === c1.id)!.handoverCode!, /^\d{4}$/)
})
const c2 = createContribution(s, R, 'don_daastan', draft('75'), today)
s = c2.state
await ok('4. second donor contributes 75 → 75 remaining', () => assert.equal(P().remaining, 75))
s = act(s, c2.id, 'accept', 'organization')
await ok('5. org accepts second → 125 accepted', () => assert.equal(P().accepted, 125))
const code = (id: string) => s.contributions.find((c) => c.id === id)!.handoverCode!
s = act(s, c1.id, 'complete', 'organization', { code: code(c1.id) })
s = act(s, c2.id, 'complete', 'organization', { code: code(c2.id) })
await ok('6–7. both handovers confirmed with codes → 125 delivered, 75 still needed', () => {
  assert.deepEqual([P().delivered, P().accepted, P().remaining], [125, 0, 75])
})
await ok('8. impact: +125 pledged, +125 accepted, +125 delivered, +2 completions', () => {
  const i = impactOf(s)
  assert.equal(i.mealsDelivered - base.mealsDelivered, 125)
  assert.equal(i.mealsAccepted - base.mealsAccepted, 125)
  assert.equal(i.mealsPledged - base.mealsPledged, 125)
  assert.equal(i.completedContributions - base.completedContributions, 2)
})

console.log('Invalid actions & cancellations')
await ok('duplicate delivery confirmation is rejected (no double counting)', () => throwsCode(() => act(s, c1.id, 'complete', 'organization', { code: code(c1.id) }), 'stale'))
await ok('donor cannot confirm their own delivery', () => {
  const x = createContribution(s, R, 'don_hamid', draft('5'), today)
  throwsCode(() => act(x.state, x.id, 'accept', 'donor'))
})
await ok('empty, zero, decimal and over-remaining quantities are rejected', () => {
  for (const q of ['', '0', '2.5', '-3']) assert.ok(validateContribution(s, req(), draft(q), today).quantity, q)
  assert.match(validateContribution(s, req(), draft('76'), today).quantity!, /Only 75/)
})
await ok('two donors racing for the last 75: second submit fails with a conflict', () => {
  const stale = s // both donors loaded the page on this state
  const first = createContribution(stale, R, 'don_hamid', draft('75'), today)
  throwsCode(() => createContribution(first.state, R, 'don_noor', draft('75'), today), 'conflict')
})
const c3 = createContribution(s, R, 'don_hamid', draft('30'), today)
s = c3.state
s = act(s, c3.id, 'accept', 'organization')
await ok('cancelling after acceptance requires a reason, then returns 30 meals', () => {
  throwsCode(() => act(s, c3.id, 'cancel', 'donor'))
  s = act(s, c3.id, 'cancel', 'donor', { note: 'Our cook is ill' })
  assert.equal(P().remaining, 75)
})
const c4 = createContribution(s, R, 'don_noor', draft('40'), today)
s = c4.state
await ok('decline requires an explanation and returns meals', () => {
  throwsCode(() => act(s, c4.id, 'decline', 'organization'))
  s = act(s, c4.id, 'decline', 'organization', { note: 'We need packed boxes' })
  assert.equal(P().remaining, 75)
})
await ok('declined contribution cannot be accepted later', () => throwsCode(() => act(s, c4.id, 'accept', 'organization'), 'stale'))
await ok('clarification → donor reply → back to awaiting review', () => {
  const x = createContribution(s, R, 'don_noor', draft('10'), today)
  let t = act(x.state, x.id, 'clarify', 'organization', { note: 'Nut-free?' })
  t = act(t, x.id, 'reply', 'donor', { note: 'Yes, no nuts' })
  assert.equal(t.contributions.find((c) => c.id === x.id)!.status, 'pending')
})

console.log('Delivery scenarios')
const c5 = createContribution(s, R, 'don_noor', draft('50'), today)
s = c5.state
s = act(s, c5.id, 'accept', 'organization')
await ok(`wrong codes are counted and lock after ${MAX_CODE_ATTEMPTS} attempts`, () => {
  let t = s
  for (let i = 0; i < MAX_CODE_ATTEMPTS; i++) {
    try {
      act(t, c5.id, 'complete', 'organization', { code: code(c5.id) === '0000' ? '1111' : '0000' })
    } catch (e) {
      t = (e as { state: AppState }).state
    }
  }
  assert.equal(t.contributions.find((c) => c.id === c5.id)!.codeAttempts, MAX_CODE_ATTEMPTS)
  throwsCode(() => act(t, c5.id, 'complete', 'organization', { code: code(c5.id) }), 'locked')
})
await ok('partial delivery: received 40 of 50 needs a note; 10 return to the request', () => {
  throwsCode(() => act(s, c5.id, 'complete', 'organization', { code: code(c5.id), receivedQuantity: 40 }))
  s = act(s, c5.id, 'complete', 'organization', { code: code(c5.id), receivedQuantity: 40, note: '10 boxes damaged' })
  assert.deepEqual([P().delivered, P().remaining], [165, 35])
})
const c6 = createContribution(s, R, 'don_hamid', draft('20'), today)
s = c6.state
s = act(s, c6.id, 'accept', 'organization')
await ok('food not received: not counted as delivered, capacity released, donor can dispute', () => {
  s = act(s, c6.id, 'not-received', 'organization', { note: 'Donor did not arrive' })
  assert.equal(P().delivered, 165)
  assert.equal(P().remaining, 35)
  s = raiseIssue(s, c6.id, 'donor', 'Delivered but not confirmed', 'I handed them to the guard at 5:10 PM')
  assert.ok(s.issues.some((i) => i.contributionId === c6.id && !i.resolved))
})
await ok('donor running late: reschedule outside the window needs a note', () => {
  const x = createContribution(s, R, 'don_ayesha', draft('5'), today)
  let t = act(x.state, x.id, 'accept', 'organization')
  throwsCode(() => act(t, x.id, 'reschedule', 'donor', { arrivalTime: '18:30' }))
  t = act(t, x.id, 'reschedule', 'donor', { arrivalTime: '18:30', note: 'Stuck in traffic' })
  assert.equal(t.contributions.find((c) => c.id === x.id)!.arrivalTime, '18:30')
})

console.log('Request changes')
await ok('quantity can’t drop below accepted + delivered; increase reopens pledging', () => {
  const firm = P().delivered + P().accepted
  throwsCode(() => updateRequest(s, R, 'org_alnoor', { ...draftFromRequest(req()), mealsNeeded: String(firm - 1) }, today))
  s = updateRequest(s, R, 'org_alnoor', { ...draftFromRequest(req()), mealsNeeded: '250' }, today)
  assert.equal(P().remaining, 85)
})
await ok('editing after pledges flags live contributions for the donor', () => {
  const x = createContribution(s, R, 'don_ayesha', draft('5'), today)
  const t = updateRequest(x.state, R, 'org_alnoor', { ...draftFromRequest(req()), windowEnd: '18:30' }, today)
  assert.equal(t.contributions.find((c) => c.id === x.id)!.requestChangedSincePledge, true)
})
await ok('cancelling a request withdraws live pledges but keeps delivered meals', () => {
  const x = createContribution(s, R, 'don_ayesha', draft('5'), today)
  const t = cancelRequest(x.state, R, 'org_alnoor', 'Venue flooded')
  assert.equal(t.contributions.find((c) => c.id === x.id)!.status, 'cancelled')
  assert.equal(progressOf(t, t.requests.find((r) => r.id === R)!, today).delivered, 165)
  assert.equal(progressOf(t, t.requests.find((r) => r.id === R)!, today).status, 'cancelled')
})
await ok('expired request (date passed) accepts no pledges', () => {
  const r = s.requests.find((x) => x.id === 'req_nightshift')!
  assert.equal(progressOf(s, r, today).status, 'expired')
  assert.equal(progressOf(s, r, today).overdueHandovers, 1)
})

console.log('Verification, privacy, volunteers, safety')
await ok('pending org requests are held (not public); declined org cannot publish', () => {
  const r = s.requests.find((x) => x.id === 'req_students')!
  assert.equal(progressOf(s, r, today).status, 'held')
  throwsCode(() => createRequest(s, 'org_barakah', { ...draftFromRequest(r), date: addDays(3) }, today), 'forbidden')
})
await ok('admin verifies org → its request opens', () => {
  const t = setVerification(s, 'org_ummah', 'verified', 'Hostel letter checked')
  assert.equal(progressOf(t, t.requests.find((x) => x.id === 'req_students')!, today).status, 'open')
})
await ok('coordination details: hidden from pending donors, shown after acceptance', () => {
  const x = createContribution(s, R, 'don_ayesha', draft('5'), today)
  assert.equal(canSeeCoordination(x.state, req(), 'donor', 'don_ayesha'), true) // Ayesha already has an accepted one here
  assert.equal(canSeeCoordination(x.state, s.requests.find((q) => q.id === 'req_jumuah')!, 'donor', 'don_ayesha'), false)
})
await ok('volunteer task: only one volunteer can accept; no-show can be released', () => {
  const con = s.contributions.find((c) => c.id === 'con_2')!
  let t = act(s, con.id, 'accept', 'organization')
  t = createTask(t, con.id, 'org_alnoor', 'Collect from Hamid & Sons warehouse gate 2')
  const task = t.tasks.find((x) => x.contributionId === con.id)!
  t = taskAct(t, task.id, 'accept', 'volunteer', 'vol_sana')
  throwsCode(() => taskAct(t, task.id, 'accept', 'volunteer', 'vol_usman'), 'conflict')
  t = taskAct(t, task.id, 'release', 'organization', 'org_alnoor', 'No response by 4 PM')
  assert.equal(t.tasks.find((x) => x.id === task.id)!.status, 'open')
})
await ok('food safety: cooked food >2h at room temperature blocks submission', () => {
  const d = draft('5', { cookedAt: '12:00', arrivalTime: '17:00', storage: 'Room temperature' })
  assert.equal(safetyWarnings(d, 'Packed iftar box')[0].level, 'stop')
  assert.ok(validateContribution(s, req(), d, today).storage)
  assert.equal(safetyWarnings(d, 'Dates & water').length, 0)
})
await ok('missing allergen info and vague descriptions are rejected', () => {
  const e = validateContribution(s, req(), draft('5', { allergens: [], foodDescription: 'food' }), today)
  assert.ok(e.allergens && e.foodDescription)
})

console.log('Simulated backend')
resetServer()
await ok('repeated submit with the same idempotency key writes once', async () => {
  const key = newKey()
  const fn = (st: AppState) => {
    const r = createContribution(st, 'req_jumuah', 'don_ayesha', draft('10'), today)
    return { state: r.state, result: r.id }
  }
  const a = await mutate(key, fn)
  const b = await mutate(key, fn)
  assert.equal(a.result, b.result)
  assert.equal(serverState().contributions.filter((c) => c.requestId === 'req_jumuah' && c.donorId === 'don_ayesha').length, 1)
})
await ok('offline and server failures reject and save nothing', async () => {
  const before = serverState().contributions.length
  setNetwork({ offline: true })
  await assert.rejects(mutate(newKey(), (st) => ({ state: createContribution(st, 'req_jumuah', 'don_noor', draft('5'), today).state, result: 1 })), NetworkError)
  setNetwork({ offline: false, failNext: true })
  await assert.rejects(mutate(newKey(), (st) => ({ state: createContribution(st, 'req_jumuah', 'don_noor', draft('5'), today).state, result: 1 })), NetworkError)
  assert.equal(serverState().contributions.length, before)
})


// ---------------------------------------------------------------- Accounts and onboarding
await ok('every published demo login works; wrong password is refused with one message', () => {
  const s = seedState()
  for (const d of DEMO_LOGINS) assert.deepEqual(login(s, d.email, DEMO_PASSWORD), { role: d.role, actorId: d.actorId })
  assert.throws(() => login(s, 'ayesha@demo.sufra', 'wrong-pass'), /don’t match/)
  assert.throws(() => login(s, 'nobody@demo.sufra', DEMO_PASSWORD), /don’t match/)
})
await ok('donor sign-up creates an account that can log in; duplicate email is refused', () => {
  const s0 = seedState()
  const d = { name: 'Test Donor', email: 'New@Example.com', password: 'longpassword', kind: 'Individual' as const, area: 'F-6, Islamabad' }
  const r = registerDonor(s0, d)
  assert.equal(login(r.state, 'new@example.com', 'longpassword').actorId, r.result.actorId)
  assert.ok(!r.state.accounts.some((a) => a.passwordHash.includes('longpassword')))
  assert.throws(() => registerDonor(r.state, d), DomainError)
})
await ok('a newly registered organization is pending and its requests stay hidden', () => {
  const s0 = seedState()
  const draft = { name: 'Coordinator Name', email: 'org@example.com', password: 'longpassword', orgName: 'Test Masjid Committee', kind: 'Masjid' as const, phone: '+92 300 1234567', area: 'G-6, Islamabad', about: 'Nightly iftar for workers and travellers near the market.', servesSince: '2015', regNumber: '', documents: [] }
  assert.ok(validateOrg(s0, draft).documents)
  const ready = { ...draft, documents: [{ kind: 'Letter on letterhead' as const, fileName: 'letter.pdf', sizeKb: 120 }] }
  const r = registerOrganization(s0, ready)
  const org = r.state.organizations.find((o) => o.id === r.result.actorId)!
  assert.equal(org.verification, 'pending')
  const c = createRequest(r.state, org.id, { ...draftFromRequest(s0.requests[0]), date: addDays(1) }, today)
  const req = c.state.requests.find((x) => x.id === c.id)!
  assert.equal(isPublic(c.state, req), false)
  assert.equal(isPublic(setVerification(c.state, org.id, 'verified', 'Letter checked'), req), true)
})
await ok('volunteers see no tasks until approved; an organization approves or declines with a reason', () => {
  const s0 = seedState()
  const r = registerVolunteer(s0, { name: 'Vol Test', email: 'vol@example.com', password: 'longpassword', area: 'G-11', transport: 'Motorbike', availability: ['Mon', 'Before iftar (4–7 PM)'], orgIds: ['org_alnoor'] })
  const vid = r.result.actorId
  const open = r.state.tasks.find((t) => t.status === 'open' && t.orgId === 'org_alnoor')
  if (open) assert.throws(() => taskAct(r.state, open.id, 'accept', 'volunteer', vid), /approved/)
  assert.throws(() => decideMembership(r.state, 'org_alnoor', vid, 'declined', ''), DomainError)
  const s2 = decideMembership(r.state, 'org_alnoor', vid, 'approved')
  if (open) assert.equal(taskAct(s2, open.id, 'accept', 'volunteer', vid).tasks.find((t) => t.id === open.id)!.volunteerId, vid)
  assert.throws(() => applyToOrg(s2, vid, 'org_alnoor'), DomainError)
  assert.throws(() => applyToOrg(s2, vid, 'org_ummah'), /verified/)
})

await ok('only the founder has founder powers; operations staff are refused', () => {
  const s0 = seedState()
  assert.equal(isFounder(s0, { role: 'admin', actorId: 'adm_founder' }), true)
  assert.equal(isFounder(s0, { role: 'admin', actorId: 'adm_fatima' }), false)
  assert.throws(() => changeVerification(s0, 'adm_fatima', 'org_alnoor', 'declined', 'Documents expired last month'), /Only the founder/)
  assert.throws(() => setAccountPaused(s0, 'adm_fatima', s0.accounts[0].id, true, 'Spam pledges'), /Only the founder/)
})
await ok('founder pauses and restores an account; a paused account cannot log in; founder cannot pause self', () => {
  const s0 = seedState()
  const ayesha = s0.accounts.find((a) => a.email === 'ayesha@demo.sufra')!
  assert.throws(() => setAccountPaused(s0, 'adm_founder', ayesha.id, true, ''), DomainError)
  const s1 = setAccountPaused(s0, 'adm_founder', ayesha.id, true, 'Repeated no-shows')
  assert.throws(() => login(s1, 'ayesha@demo.sufra', DEMO_PASSWORD), /paused/)
  const s2 = setAccountPaused(s1, 'adm_founder', ayesha.id, false)
  assert.equal(login(s2, 'ayesha@demo.sufra', DEMO_PASSWORD).actorId, ayesha.actorId)
  const own = s0.accounts.find((a) => a.actorId === 'adm_founder')!
  assert.throws(() => setAccountPaused(s0, 'adm_founder', own.id, true, 'testing self'), /own founder/)
})
await ok('founder revokes verification (requests hide), takes down a request, decides volunteers and adds team members', () => {
  const s0 = seedState()
  const req = s0.requests.find((r) => r.orgId === 'org_alnoor' && r.state === 'active')!
  const s1 = changeVerification(s0, 'adm_founder', 'org_alnoor', 'pending', 'Re-checking registration after a complaint')
  assert.equal(isPublic(s1, req), false)
  const s2 = takeDownRequest(s0, 'adm_founder', req.id, 'Duplicate of another request')
  assert.equal(s2.requests.find((r) => r.id === req.id)!.state, 'cancelled')
  const s3 = founderDecideMembership(s0, 'adm_founder', 'org_alnoor', 'vol_zainab', 'approved')
  assert.equal(s3.volunteers.find((v) => v.id === 'vol_zainab')!.memberships!.find((m) => m.orgId === 'org_alnoor')!.status, 'approved')
  const s4 = addTeamMember(s0, 'adm_founder', { name: 'New Lead', title: 'Verification lead', email: 'lead@example.com', password: 'longpassword', level: 'operations' })
  const r = login(s4, 'lead@example.com', 'longpassword')
  assert.equal(r.role, 'admin')
  assert.equal(isFounder(s4, r), false)
  assert.throws(() => addTeamMember(s4, 'adm_founder', { name: 'Dup', title: 'X lead', email: 'lead@example.com', password: 'longpassword', level: 'operations' }), DomainError)
})

console.log(`\n${passed} checks passed.`)
