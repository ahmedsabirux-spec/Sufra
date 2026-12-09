// DEMONSTRATION DATA — fictional organizations, donors and activity.
// None of this represents real-world meals, partnerships or users.
import type { AppState, Contribution, ContributionStatus, MealRequest, Role } from './types.ts'

export const STATE_VERSION = 3

export function isoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
export function todayIso(): string {
  return isoDate(new Date())
}
export function addDays(days: number, from = new Date()): string {
  const d = new Date(from)
  d.setDate(d.getDate() + days)
  return isoDate(d)
}
function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 3600_000).toISOString()
}

function con(
  id: string,
  requestId: string,
  donorId: string,
  quantity: number,
  foodDescription: string,
  steps: [ContributionStatus, Role, number, string?][],
  extra: Partial<Contribution> = {},
): Contribution {
  const history = steps.map(([status, by, h, note]) => ({ status, by, at: hoursAgo(h), note }))
  const last = history[history.length - 1].status
  return {
    id,
    requestId,
    donorId,
    quantity,
    foodDescription,
    preparation: 'Cooked fresh in our kitchen the same afternoon; kept hot in insulated containers until handover.',
    handover: 'Donor drops off',
    cookedAt: '15:30',
    arrivalTime: '17:00',
    donorPhoneNote: 'Call on arrival.',
    safetyAcknowledged: true,
    status: last,
    handoverCode: last === 'accepted' || last === 'completed' ? String(4000 + Number(id.replace(/\D/g, '')) * 137 % 5000) : null,
    history,
    createdAt: history[0].at,
    isDemo: true,
    ...extra,
  }
}

export function seedState(): AppState {
  const req = (r: Omit<MealRequest, 'createdAt' | 'closed' | 'isDemo'> & { closed?: boolean }): MealRequest => ({
    createdAt: hoursAgo(30),
    isDemo: true,
    ...r,
    closed: r.closed ?? false,
  })

  const requests: MealRequest[] = [
    req({
      id: 'req_labourers',
      orgId: 'org_alnoor',
      title: 'Iftar boxes for daily-wage workers at the markaz',
      mealType: 'Packed iftar box',
      mealsNeeded: 150,
      date: addDays(1),
      windowStart: '16:30',
      windowEnd: '17:45',
      handover: 'Either',
      area: 'G-9 Markaz, Islamabad',
      requirements: ['Halal', 'Individually packed', 'Include dates & water'],
      notes: 'Rice-based meal with protein preferred. Each box should include 2–3 dates and a small water bottle.',
      coordination: 'Enter through the side gate on the service road. Ask for Br. Hamza at the iftar table. Boxes are counted on arrival.',
    }),
    req({
      id: 'req_commuters',
      orgId: 'org_rahma',
      title: 'Dates & water for commuters at the bus stop',
      mealType: 'Dates & water',
      mealsNeeded: 300,
      date: addDays(3),
      windowStart: '16:00',
      windowEnd: '17:30',
      handover: 'Donor drops off',
      area: 'Saddar, Rawalpindi',
      requirements: ['Individually packed', 'Sealed water'],
      notes: 'Small sealed packs (3 dates + 250ml water) handed out to commuters who can’t reach home by maghrib.',
      coordination: 'Drop at the Rahma Food Trust office on the ground floor. Volunteers wear green vests. Contact desk: Sr. Mariam.',
    }),
    req({
      id: 'req_families',
      orgId: 'org_madina',
      title: 'Hot daal chawal for families at the community kitchen',
      mealType: 'Hot meal (bulk)',
      mealsNeeded: 120,
      date: addDays(1),
      windowStart: '15:30',
      windowEnd: '16:45',
      handover: 'Organization collects',
      area: 'I-8, Islamabad',
      requirements: ['Halal', 'Vegetarian'],
      notes: 'Bulk hot food in sealed degs or containers. We portion and serve on site.',
      coordination: 'Our van collects from your kitchen. Share the pickup gate and a contact number after acceptance.',
    }),
    req({
      id: 'req_children',
      orgId: 'org_madina',
      title: 'Fruit & snacks for the children’s iftar',
      mealType: 'Fruit & snacks',
      mealsNeeded: 50,
      date: addDays(2),
      windowStart: '16:00',
      windowEnd: '17:00',
      handover: 'Donor drops off',
      area: 'I-8, Islamabad',
      requirements: ['Nut-free', 'Individually packed'],
      notes: 'Fruit cups or banana + juice box. Please avoid nuts — some children have allergies.',
      coordination: 'Drop at the kitchen’s front desk. Ask for Sr. Nadia.',
    }),
    req({
      id: 'req_students',
      orgId: 'org_ummah',
      title: 'Iftar boxes for hostel students',
      mealType: 'Packed iftar box',
      mealsNeeded: 60,
      date: addDays(4),
      windowStart: '17:00',
      windowEnd: '18:00',
      handover: 'Either',
      area: 'F-11, Islamabad',
      requirements: ['Halal', 'Individually packed'],
      notes: 'Simple boxes for students staying in hostels during exams.',
      coordination: 'Message the coordinator after acceptance to agree a drop point.',
    }),
    req({
      id: 'req_nightshift',
      orgId: 'org_alnoor',
      title: 'Iftar for night-shift hospital staff',
      mealType: 'Packed iftar box',
      mealsNeeded: 80,
      date: addDays(-1),
      windowStart: '16:30',
      windowEnd: '17:30',
      handover: 'Either',
      area: 'G-9, Islamabad',
      requirements: ['Halal', 'Individually packed'],
      notes: 'Boxed meal with dates and water for staff starting the night shift.',
      coordination: 'Main gate, ask for Br. Hamza.',
    }),
  ]

  const contributions: Contribution[] = [
    con('con_1', 'req_nightshift', 'don_daastan', 50, 'Chicken pulao boxes with raita and dates', [
      ['pending', 'donor', 52],
      ['accepted', 'organization', 50],
      ['completed', 'organization', 26],
    ]),
    con('con_2', 'req_nightshift', 'don_hamid', 30, 'Aloo keema boxes with naan and dates', [
      ['pending', 'donor', 49],
      ['accepted', 'organization', 47],
      ['completed', 'organization', 25],
    ]),
    con('con_3', 'req_labourers', 'don_daastan', 60, 'Chicken biryani boxes with dates and water', [
      ['pending', 'donor', 20],
      ['accepted', 'organization', 18],
    ]),
    con('con_4', 'req_labourers', 'don_hamid', 20, 'Chana pulao boxes with dates', [['pending', 'donor', 3]], {
      handover: 'Organization collects',
      arrivalTime: '16:45',
      cookedAt: '15:00',
    }),
    con('con_5', 'req_commuters', 'don_hamid', 100, 'Sealed packs: 3 Ajwa dates + 250ml water', [
      ['pending', 'donor', 12],
      ['accepted', 'organization', 10],
    ], { preparation: 'Pre-packed, sealed and stored dry at room temperature. No cooked food.', cookedAt: '12:00', arrivalTime: '16:15' }),
    con('con_6', 'req_families', 'don_daastan', 40, 'Daal chawal in 2 sealed degs', [
      ['pending', 'donor', 8],
      ['clarification', 'organization', 6, 'Is the daal made without any meat stock? Our families need it fully vegetarian.'],
    ], { handover: 'Organization collects', arrivalTime: '15:45', cookedAt: '14:30' }),
    con('con_7', 'req_children', 'don_ayesha', 50, 'Banana + mango juice box packs', [
      ['pending', 'donor', 26],
      ['accepted', 'organization', 24],
    ], { preparation: 'Bought fresh the same morning, packed at home, kept in a cool room.', cookedAt: '10:00', arrivalTime: '16:30' }),
  ]

  return {
    version: STATE_VERSION,
    organizations: [
      {
        id: 'org_alnoor',
        name: 'Al-Noor Community Masjid',
        kind: 'Masjid',
        area: 'G-9, Islamabad',
        verification: 'verified',
        verifiedNote: 'Sample verification: registration and committee contact checked by a Sufra reviewer.',
        about: 'Runs a nightly iftar table near the markaz for workers, travellers and neighbours.',
        servesSince: '2016',
      },
      {
        id: 'org_rahma',
        name: 'Rahma Food Trust',
        kind: 'Charity',
        area: 'Saddar, Rawalpindi',
        verification: 'verified',
        verifiedNote: 'Sample verification: charity registration and office address checked by a Sufra reviewer.',
        about: 'Volunteer-led trust distributing dates and water at busy transit points before maghrib.',
        servesSince: '2019',
      },
      {
        id: 'org_madina',
        name: 'Madina Welfare Kitchen',
        kind: 'Community kitchen',
        area: 'I-8, Islamabad',
        verification: 'verified',
        verifiedNote: 'Sample verification: kitchen visit and committee contact checked by a Sufra reviewer.',
        about: 'Community kitchen serving hot iftar to families from the surrounding sectors.',
        servesSince: '2012',
      },
      {
        id: 'org_ummah',
        name: 'Ummah Youth Collective',
        kind: 'Charity',
        area: 'F-11, Islamabad',
        verification: 'pending',
        verifiedNote: 'Verification in progress — documents submitted, not yet reviewed.',
        about: 'Student volunteers organizing iftar for hostel residents.',
        servesSince: '2025',
      },
    ],
    donors: [
      { id: 'don_ayesha', name: 'Ayesha Khan', kind: 'Individual', area: 'F-10, Islamabad' },
      { id: 'don_daastan', name: 'Daastan Kitchen', kind: 'Restaurant', area: 'Blue Area, Islamabad' },
      { id: 'don_hamid', name: 'Hamid & Sons Traders', kind: 'Business', area: 'I-9, Islamabad' },
    ],
    requests,
    contributions,
  }
}

export const DEMO_PEOPLE: Record<string, string> = {
  org_alnoor: 'Hamza Siddiqui, iftar coordinator',
  org_madina: 'Nadia Rahman, kitchen lead',
  org_rahma: 'Mariam Qureshi, operations',
  org_ummah: 'Bilal Ahmed, student lead',
  don_ayesha: 'Home cook giving on behalf of her family',
  don_daastan: 'Restaurant donating surplus capacity',
  don_hamid: 'Local business sponsoring meals',
}
