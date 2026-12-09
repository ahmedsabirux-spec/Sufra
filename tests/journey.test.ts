// Runs the brief's "Test the main journey" (section 15) against the pure domain logic.
// Usage: npm test
import assert from 'node:assert/strict'
import { seedState, addDays, todayIso } from '../src/lib/seed.ts'
import {
  createRequest,
  createContribution,
  transition,
  progressOf,
  impactOf,
  validateContribution,
  closeRequest,
  canSeeCoordination,
  type ContributionDraft,
} from '../src/lib/domain.ts'

const today = todayIso()
let s = seedState()
const before = impactOf(s)
let passed = 0
const ok = (name: string, fn: () => void) => {
  fn()
  passed++
  console.log('  ✓ ' + name)
}

// 1–3: organization creates a 200-meal request
const created = createRequest(s, 'org_alnoor', {
  title: 'Community Iftar — 200 meals needed for Friday',
  mealType: 'Packed iftar box',
  mealsNeeded: '200',
  date: addDays(2),
  windowStart: '16:30',
  windowEnd: '18:00',
  handover: 'Either',
  area: 'G-9, Islamabad',
  requirements: ['Halal'],
  notes: '',
  coordination: 'Side gate, ask for Hamza.',
})
s = created.state
const req = () => s.requests.find((r) => r.id === created.id)!

const draft = (q: string): ContributionDraft => ({
  quantity: q,
  foodDescription: 'Chicken biryani boxes',
  preparation: 'Cooked at home at 3pm, kept hot.',
  handover: 'Donor drops off',
  cookedAt: '15:00',
  arrivalTime: '17:00',
  donorPhoneNote: '',
  safetyAcknowledged: true,
})

ok('new request shows 200 remaining', () => assert.equal(progressOf(s, req()).remaining, 200))

// 4–6: donor contributes 50
const c1 = createContribution(s, req(), 'don_ayesha', draft('50'), today)
s = c1.state
ok('pledge of 50 reserves capacity (150 remaining, 50 awaiting review)', () => {
  const p = progressOf(s, req())
  assert.equal(p.remaining, 150)
  assert.equal(p.awaitingReview, 50)
  assert.equal(p.accepted, 0)
})
ok('donor cannot see private coordination before acceptance', () =>
  assert.equal(canSeeCoordination(s, req(), 'donor', 'don_ayesha'), false))

// 7–9: organization accepts
s = transition(s, c1.id, 'accept', 'organization')
ok('accepted quantity and progress are correct', () => {
  const p = progressOf(s, req())
  assert.equal(p.accepted, 50)
  assert.equal(p.awaitingReview, 0)
  assert.equal(p.remaining, 150)
})
ok('accepted donor now sees coordination details', () =>
  assert.equal(canSeeCoordination(s, req(), 'donor', 'don_ayesha'), true))
ok('donors cannot accept their own contribution', () =>
  assert.throws(() => transition(s, c1.id, 'complete', 'donor', { code: '0000' })))

// 10–11: mark received with handover code
const code = s.contributions.find((c) => c.id === c1.id)!.handoverCode!
ok('wrong handover code is rejected', () =>
  assert.throws(() => transition(s, c1.id, 'complete', 'organization', { code: '0000' === code ? '1111' : '0000' })))
s = transition(s, c1.id, 'complete', 'organization', { code })
ok('verified impact increases by exactly 50 delivered meals', () => {
  const after = impactOf(s)
  assert.equal(after.mealsDelivered - before.mealsDelivered, 50)
  assert.equal(after.completedContributions - before.completedContributions, 1)
})
ok('completed contribution cannot be completed again (no double counting)', () =>
  assert.throws(() => transition(s, c1.id, 'complete', 'organization', { code })))

// Partial fulfilment with a second donor
const c2 = createContribution(s, req(), 'don_daastan', draft('120'), today)
s = c2.state
s = transition(s, c2.id, 'accept', 'organization')
ok('second donor: 50 delivered + 120 accepted, 30 remaining', () => {
  const p = progressOf(s, req())
  assert.deepEqual([p.delivered, p.accepted, p.remaining], [50, 120, 30])
})

// Edge cases
ok('empty contribution is invalid', () => assert.ok(validateContribution(s, req(), draft(''), today).quantity))
ok('zero / decimal contribution is invalid', () => {
  assert.ok(validateContribution(s, req(), draft('0'), today).quantity)
  assert.ok(validateContribution(s, req(), draft('2.5'), today).quantity)
})
ok('contribution exceeding remaining is rejected', () => {
  assert.match(validateContribution(s, req(), draft('31'), today).quantity!, /Only 30/)
  assert.throws(() => createContribution(s, req(), 'don_hamid', draft('31'), today))
})
ok('missing food-safety acknowledgement is rejected', () =>
  assert.ok(validateContribution(s, req(), { ...draft('5'), safetyAcknowledged: false }, today).safetyAcknowledged))
ok('handover outside the window is rejected', () =>
  assert.ok(validateContribution(s, req(), { ...draft('5'), arrivalTime: '19:00' }, today).arrivalTime))

const c3 = createContribution(s, req(), 'don_hamid', draft('30'), today)
s = c3.state
ok('request becomes fully pledged at 0 remaining', () => assert.equal(progressOf(s, req()).status, 'fully-pledged'))
s = transition(s, c3.id, 'cancel', 'donor')
ok('cancelled contribution releases its 30 meals', () => assert.equal(progressOf(s, req()).remaining, 30))
const c4 = createContribution(s, req(), 'don_hamid', draft('30'), today)
s = c4.state
s = transition(s, c4.id, 'decline', 'organization')
ok('declined contribution releases capacity and is not counted as pledged', () => {
  assert.equal(progressOf(s, req()).remaining, 30)
  assert.equal(impactOf(s, (c) => c.requestId === created.id).mealsPledged, 170)
})
ok('declined contribution cannot be accepted later', () =>
  assert.throws(() => transition(s, c4.id, 'accept', 'organization')))

// Clarification round-trip
const c5 = createContribution(s, req(), 'don_hamid', draft('30'), today)
s = c5.state
ok('clarification requires a question', () => assert.throws(() => transition(s, c5.id, 'clarify', 'organization')))
s = transition(s, c5.id, 'clarify', 'organization', { note: 'Is it nut-free?' })
s = transition(s, c5.id, 'reply', 'donor', { note: 'Yes, no nuts.' })
s = transition(s, c5.id, 'accept', 'organization')
ok('fully accepted request shows "fulfilled"', () => assert.equal(progressOf(s, req()).status, 'fulfilled'))
ok('fulfilled request rejects new pledges', () =>
  assert.match(validateContribution(s, req(), draft('1'), today).quantity!, /fully pledged/))

s = closeRequest(s, created.id, 'org_alnoor')
ok('closed request accepts no pledges', () => assert.equal(progressOf(s, req()).remaining, 0))

console.log(`\n${passed} checks passed.`)
