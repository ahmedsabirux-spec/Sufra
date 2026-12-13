// DEMONSTRATION DATA — fictional organizations, people and activity. Nothing here is a real partnership or real impact.
import type { AppState, Contribution, ContributionEvent, ContributionStatus, MealRequest, Role, VolunteerTask } from './types.ts'

export const STATE_VERSION = 7

/** Published demo credentials for judges (also shown on the sign-in screen). */
export const DEMO_PASSWORD = 'sufra-demo'
export const DEMO_LOGINS: { email: string; role: Role; actorId: string; label: string }[] = [
  { email: 'ayesha@demo.sufra', role: 'donor', actorId: 'don_ayesha', label: 'Ayesha Khan · home cook' },
  { email: 'daastan@demo.sufra', role: 'donor', actorId: 'don_daastan', label: 'Daastan Kitchen · restaurant' },
  { email: 'noor@demo.sufra', role: 'donor', actorId: 'don_noor', label: 'Noor Caterers · caterer' },
  { email: 'hamid@demo.sufra', role: 'donor', actorId: 'don_hamid', label: 'Hamid & Sons · business' },
  { email: 'alnoor@demo.sufra', role: 'organization', actorId: 'org_alnoor', label: 'Al-Noor Community Masjid · verified' },
  { email: 'madina@demo.sufra', role: 'organization', actorId: 'org_madina', label: 'Madina Welfare Kitchen · verified' },
  { email: 'rahma@demo.sufra', role: 'organization', actorId: 'org_rahma', label: 'Rahma Food Trust · verified' },
  { email: 'ummah@demo.sufra', role: 'organization', actorId: 'org_ummah', label: 'Ummah Youth Collective · pending review' },
  { email: 'barakah@demo.sufra', role: 'organization', actorId: 'org_barakah', label: 'Barakah Street Helpers · declined' },
  { email: 'usman@demo.sufra', role: 'volunteer', actorId: 'vol_usman', label: 'Usman Tariq · motorbike' },
  { email: 'sana@demo.sufra', role: 'volunteer', actorId: 'vol_sana', label: 'Sana Malik · car' },
  { email: 'zainab@demo.sufra', role: 'volunteer', actorId: 'vol_zainab', label: 'Zainab Hussain · awaiting approval' },
  { email: 'founder@demo.sufra', role: 'admin', actorId: 'adm_founder', label: 'Ahmed Sabir · Founder, all permissions' },
  { email: 'fatima@demo.sufra', role: 'admin', actorId: 'adm_fatima', label: 'Fatima Shah · Sufra operations' },
]

/** Demo-grade hash (FNV-1a) so plain passwords are never stored. Production uses Supabase Auth. */
export function hashPassword(pw: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < pw.length; i++) {
    h ^= pw.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return 'fnv1a:' + h.toString(16).padStart(8, '0')
}

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const todayIso = () => isoDate(new Date())
export function addDays(days: number, from = new Date()): string {
  const d = new Date(from)
  d.setDate(d.getDate() + days)
  return isoDate(d)
}
const ago = (h: number) => new Date(Date.now() - h * 3600_000).toISOString()

type Step = [ContributionStatus, Role, number, string?, ContributionEvent['kind']?]

let codeSeed = 3
function con(id: string, requestId: string, donorId: string, quantity: number, food: string, steps: Step[], extra: Partial<Contribution> = {}): Contribution {
  const history = steps.map(([status, by, h, note, kind]) => ({ kind: kind ?? 'status', status, by, at: ago(h), note }))
  const last = history[history.length - 1].status
  codeSeed += 1
  return {
    id,
    requestId,
    donorId,
    quantity,
    receivedQuantity: last === 'completed' ? quantity : null,
    foodDescription: food,
    allergens: ['None of these'],
    storage: 'Kept hot (above 60°C)',
    preparation: 'Cooked fresh in our kitchen the same afternoon; packed into insulated carriers.',
    meetsRequirements: true,
    requirementNote: '',
    handover: 'Donor drops off',
    cookedAt: '15:30',
    arrivalTime: '17:00',
    donorNote: 'Silver Suzuki van. Call the driver on arrival.',
    safetyAcknowledged: true,
    status: last,
    handoverCode: ['accepted', 'completed', 'not_received'].includes(last) ? String(2000 + ((codeSeed * 1373) % 7000)) : null,
    codeAttempts: 0,
    history,
    createdAt: history[0].at,
    requestChangedSincePledge: false,
    isDemo: true,
    ...extra,
  }
}

export function seedState(): AppState {
  const req = (r: Omit<MealRequest, 'createdAt' | 'updatedAt' | 'events' | 'isDemo' | 'state'> & Partial<MealRequest>): MealRequest => ({
    createdAt: ago(40),
    updatedAt: ago(40),
    events: [{ at: ago(40), kind: 'created' }],
    isDemo: true,
    state: 'active',
    ...r,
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
      dietary: ['Halal'],
      packaging: ['Individually packed', 'Include dates & water'],
      notes: 'Rice with a protein works best. Each box should include 2–3 dates and a small sealed water bottle — many workers break their fast on the spot.',
      coordination: 'Use the side gate on the service road behind the markaz. Ask for Br. Hamza at the iftar table; boxes are counted on arrival.',
    }),
    req({
      id: 'req_families',
      orgId: 'org_madina',
      title: 'Hot daal chawal for families at the community kitchen',
      mealType: 'Hot meal (bulk)',
      mealsNeeded: 120,
      date: addDays(0),
      windowStart: '15:30',
      windowEnd: '16:45',
      handover: 'Organization collects',
      area: 'I-8, Islamabad',
      dietary: ['Halal', 'Vegetarian'],
      packaging: ['Bulk containers OK'],
      notes: 'Bulk hot food in sealed degs or food-grade containers. We portion and serve on site from 5:30 PM.',
      coordination: 'Our van or a Sufra volunteer collects from your kitchen. After acceptance, share your pickup gate and a contact number in messages.',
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
      dietary: ['Halal'],
      packaging: ['Individually packed', 'Sealed water'],
      notes: 'Small sealed packs — 3 dates and a 250 ml water bottle — handed to commuters who can’t reach home by maghrib.',
      coordination: 'Drop at the Rahma Food Trust office, ground floor, next to the pharmacy. Volunteers wear green vests. Desk contact: Sr. Mariam.',
    }),
    req({
      id: 'req_children',
      orgId: 'org_madina',
      title: 'Fruit & juice for the children’s iftar',
      mealType: 'Fruit & snacks',
      mealsNeeded: 50,
      date: addDays(2),
      windowStart: '16:00',
      windowEnd: '17:00',
      handover: 'Donor drops off',
      area: 'I-8, Islamabad',
      dietary: ['Halal', 'Nut-free'],
      packaging: ['Individually packed'],
      notes: 'Fruit cups or a banana with a juice box. Please no nuts — several children have allergies.',
      coordination: 'Drop at the kitchen’s front desk. Ask for Sr. Nadia.',
    }),
    req({
      id: 'req_jumuah',
      orgId: 'org_alnoor',
      title: 'Jumu’ah community iftar — 200 meals',
      mealType: 'Packed iftar box',
      mealsNeeded: 200,
      date: addDays(5),
      windowStart: '16:30',
      windowEnd: '18:00',
      handover: 'Either',
      area: 'G-9, Islamabad',
      dietary: ['Halal'],
      packaging: ['Individually packed', 'Include dates & water', 'Disposable cutlery'],
      notes: 'Our largest iftar of the week, open to everyone in the sector. Any rice dish with protein; please label vegetarian boxes.',
      coordination: 'Main gate on the double road. Volunteers at the courtyard table will count and sign for boxes. Contact Br. Hamza.',
    }),
    req({
      id: 'req_students',
      orgId: 'org_ummah',
      title: 'Iftar boxes for hostel students during exams',
      mealType: 'Packed iftar box',
      mealsNeeded: 60,
      date: addDays(4),
      windowStart: '17:00',
      windowEnd: '18:00',
      handover: 'Either',
      area: 'F-11, Islamabad',
      dietary: ['Halal'],
      packaging: ['Individually packed'],
      notes: 'Simple boxes for students staying in hostels during exams.',
      coordination: 'Message the coordinator after acceptance to agree a drop point.',
    }),
    req({
      id: 'req_nightshift',
      orgId: 'org_alnoor',
      title: 'Iftar for night-shift hospital staff',
      mealType: 'Packed iftar box',
      mealsNeeded: 100,
      date: addDays(-1),
      windowStart: '16:30',
      windowEnd: '17:30',
      handover: 'Either',
      area: 'G-9, Islamabad',
      dietary: ['Halal'],
      packaging: ['Individually packed'],
      notes: 'Boxed meal with dates and water for staff starting the night shift.',
      coordination: 'Main gate, ask for Br. Hamza.',
    }),
    req({
      id: 'req_saddar_last',
      orgId: 'org_rahma',
      title: 'Iftar packs at the railway station',
      mealType: 'Packed iftar box',
      mealsNeeded: 120,
      date: addDays(-2),
      windowStart: '16:00',
      windowEnd: '17:15',
      handover: 'Donor drops off',
      area: 'Saddar, Rawalpindi',
      dietary: ['Halal'],
      packaging: ['Individually packed'],
      notes: 'Packed meals for travellers at the station.',
      coordination: 'Drop at the Rahma office; volunteers carry to the station.',
    }),
    req({
      id: 'req_rain',
      orgId: 'org_alnoor',
      title: 'Open-air iftar in the park',
      mealType: 'Hot meal (bulk)',
      mealsNeeded: 100,
      date: addDays(2),
      windowStart: '16:00',
      windowEnd: '17:00',
      handover: 'Organization collects',
      area: 'G-9 Park, Islamabad',
      dietary: ['Halal'],
      packaging: ['Bulk containers OK'],
      notes: 'Bulk hot food for an open-air iftar.',
      coordination: 'Van collects.',
      state: 'cancelled',
      stateNote: 'Heavy rain forecast — the park iftar moves into the masjid hall and is covered by the Jumu’ah request instead.',
    }),
  ]

  const contributions: Contribution[] = [
    // Tomorrow, partially pledged
    con('con_1', 'req_labourers', 'don_daastan', 60, 'Chicken biryani boxes with raita, 3 dates and water', [
      ['pending', 'donor', 22],
      ['accepted', 'organization', 20],
    ]),
    con('con_2', 'req_labourers', 'don_hamid', 20, 'Chana pulao boxes with 2 dates each', [['pending', 'donor', 2]], {
      handover: 'Organization collects',
      arrivalTime: '16:45',
      cookedAt: '15:15',
      meetsRequirements: false,
      requirementNote: 'Our boxes include dates but not water bottles.',
    }),
    // Today, urgent — clarification + volunteer pickup in progress
    con('con_3', 'req_families', 'don_daastan', 40, 'Daal chawal in two sealed 20-litre degs', [
      ['pending', 'donor', 9],
      ['clarification', 'organization', 7, 'Is the daal made without any meat stock? Our families need it fully vegetarian.'],
    ], { handover: 'Organization collects', arrivalTime: '15:45', cookedAt: '14:30' }),
    con('con_4', 'req_families', 'don_noor', 50, 'Vegetable pulao and daal in food-grade containers', [
      ['pending', 'donor', 26],
      ['accepted', 'organization', 24],
      ['accepted', 'volunteer', 5, 'A volunteer will collect this food', 'volunteer'],
    ], { handover: 'Organization collects', arrivalTime: '15:40', cookedAt: '14:45' }),
    // Commuters
    con('con_5', 'req_commuters', 'don_hamid', 100, 'Sealed packs: 3 Ajwa dates + 250 ml water', [
      ['pending', 'donor', 14],
      ['accepted', 'organization', 12],
    ], { storage: 'Sealed, shelf-stable', preparation: 'Pre-packed and sealed; stored dry at room temperature.', cookedAt: '12:00', arrivalTime: '16:15' }),
    con('con_6', 'req_commuters', 'don_ayesha', 30, 'Dates and water packs packed at home', [['pending', 'donor', 1]], {
      storage: 'Sealed, shelf-stable',
      preparation: 'Bought sealed water; dates packed in zip bags at home.',
      cookedAt: '11:00',
      arrivalTime: '16:30',
    }),
    // Children — fulfilled
    con('con_7', 'req_children', 'don_ayesha', 50, 'Banana + mango juice box packs', [
      ['pending', 'donor', 28],
      ['accepted', 'organization', 26],
    ], { storage: 'Room temperature', preparation: 'Bought fresh the same morning, packed at home, kept in a cool room.', cookedAt: '10:00', arrivalTime: '16:30' }),
    // Yesterday — delivered + one overdue handover
    con('con_8', 'req_nightshift', 'don_daastan', 50, 'Chicken pulao boxes with raita and dates', [
      ['pending', 'donor', 54],
      ['accepted', 'organization', 52],
      ['completed', 'organization', 27],
    ]),
    con('con_9', 'req_nightshift', 'don_hamid', 30, 'Aloo keema boxes with naan and dates', [
      ['pending', 'donor', 51],
      ['accepted', 'organization', 49],
      ['completed', 'organization', 26],
    ]),
    con('con_10', 'req_nightshift', 'don_noor', 20, 'Vegetable biryani boxes', [
      ['pending', 'donor', 50],
      ['accepted', 'organization', 48],
    ], { arrivalTime: '17:15' }),
    // Two days ago — partial receipt + no-show with a dispute
    con('con_11', 'req_saddar_last', 'don_noor', 80, 'Chicken qorma with rice, boxed', [
      ['pending', 'donor', 76],
      ['accepted', 'organization', 74],
      ['completed', 'organization', 50, 'Received 70 of 80. 10 boxes were crushed in transit and couldn’t be served.'],
    ], { receivedQuantity: 70 }),
    con('con_12', 'req_saddar_last', 'don_ayesha', 20, 'Homemade aloo paratha rolls with dates', [
      ['pending', 'donor', 75],
      ['accepted', 'organization', 73],
      ['not_received', 'organization', 49, 'Nothing arrived by 6:15 PM and we couldn’t reach the donor.'],
      ['not_received', 'donor', 30, 'Reported: Delivered but not confirmed', 'issue'],
    ], { storage: 'Kept hot (above 60°C)' }),
    // Cancelled request
    con('con_13', 'req_rain', 'don_daastan', 40, 'Mutton pulao in degs', [
      ['pending', 'donor', 30],
      ['accepted', 'organization', 28],
      ['cancelled', 'organization', 6, 'Request cancelled: Heavy rain forecast — the park iftar moves into the masjid hall.'],
    ], { handover: 'Organization collects' }),
    // Declined example on Jumu'ah
    con('con_14', 'req_jumuah', 'don_hamid', 25, 'Beef haleem in bulk containers', [
      ['pending', 'donor', 10],
      ['declined', 'organization', 8, 'We need individually packed boxes for this event — bulk haleem is hard to serve to 200 people. JazakAllah khair, please try the Madina kitchen request.'],
    ], { meetsRequirements: false, requirementNote: 'Bulk, not packed.' }),
  ]

  const tasks: VolunteerTask[] = [
    {
      id: 'task_1',
      contributionId: 'con_4',
      requestId: 'req_families',
      orgId: 'org_madina',
      volunteerId: 'vol_usman',
      status: 'assigned',
      pickupArea: 'F-7, Islamabad',
      dropArea: 'I-8, Islamabad',
      date: addDays(0),
      pickupTime: '15:40',
      instructions: 'Collect 2 sealed containers from Noor Caterers’ back entrance (Jinnah Super side). Ask for Imran. Keep containers upright and covered.',
      history: [
        { at: ago(20), status: 'open', by: 'organization' },
        { at: ago(5), status: 'assigned', by: 'volunteer' },
      ],
      isDemo: true,
    },
  ]

  return {
    version: STATE_VERSION,
    organizations: [
      { id: 'org_alnoor', name: 'Al-Noor Community Masjid', kind: 'Masjid', area: 'G-9, Islamabad', verification: 'verified', verifiedNote: 'Sample verification: registration and committee contact checked by the Sufra team.', about: 'Runs a nightly iftar table near the markaz for workers, travellers and neighbours, and a larger Jumu’ah iftar each week.', servesSince: '2016', coordinator: 'Hamza Siddiqui', tone: '#1F5D4E', isDemo: true },
      { id: 'org_madina', name: 'Madina Welfare Kitchen', kind: 'Community kitchen', area: 'I-8, Islamabad', verification: 'verified', verifiedNote: 'Sample verification: kitchen visit and committee contact checked by the Sufra team.', about: 'A community kitchen serving hot iftar to families from the surrounding sectors, plus a children’s iftar on weekends.', servesSince: '2012', coordinator: 'Nadia Rahman', tone: '#9A4A22', isDemo: true },
      { id: 'org_rahma', name: 'Rahma Food Trust', kind: 'Charity', area: 'Saddar, Rawalpindi', verification: 'verified', verifiedNote: 'Sample verification: charity registration and office checked by the Sufra team.', about: 'Volunteer-led trust handing out dates, water and packed meals at busy transit points before maghrib.', servesSince: '2019', coordinator: 'Mariam Qureshi', tone: '#2B4C7E', isDemo: true },
      { id: 'org_ummah', name: 'Ummah Youth Collective', kind: 'Charity', area: 'F-11, Islamabad', verification: 'pending', verifiedNote: 'Documents submitted — awaiting review by the Sufra team. Requests stay hidden from donors until verified.', about: 'Student volunteers organizing iftar for hostel residents during exam season.', servesSince: '2025', coordinator: 'Bilal Ahmed', tone: '#6B4E9B', isDemo: true, contactPhone: '+92 300 0000000 (sample)', regNumber: 'Student society, no registration number', submittedAt: ago(60 * 20), documents: [{ id: 'doc_u1', kind: 'Letter on letterhead', fileName: 'university-society-letter.pdf', sizeKb: 214, uploadedAt: ago(60 * 20) }, { id: 'doc_u2', kind: 'Premises photo', fileName: 'hostel-common-kitchen.jpg', sizeKb: 1180, uploadedAt: ago(60 * 20) }] },
      { id: 'org_barakah', name: 'Barakah Street Helpers', kind: 'Charity', area: 'Pirwadhai, Rawalpindi', verification: 'declined', verifiedNote: 'The registration number provided could not be matched. Upload a registration certificate or a letter from a verified masjid to reapply.', about: 'Informal group distributing food near the bus terminal.', servesSince: '2024', coordinator: 'Kamran Ali', tone: '#7A2E1F', isDemo: true },
    ],
    donors: [
      { id: 'don_ayesha', name: 'Ayesha Khan', kind: 'Individual', area: 'F-10, Islamabad', about: 'Home cook giving on behalf of her family' },
      { id: 'don_daastan', name: 'Daastan Kitchen', kind: 'Restaurant', area: 'Blue Area, Islamabad', about: 'Restaurant donating spare kitchen capacity' },
      { id: 'don_noor', name: 'Noor Caterers', kind: 'Caterer', area: 'F-7, Islamabad', about: 'Wedding caterer cooking in bulk during Ramadan' },
      { id: 'don_hamid', name: 'Hamid & Sons Traders', kind: 'Business', area: 'I-9, Islamabad', about: 'Local business sponsoring meals for staff and neighbours' },
    ],
    volunteers: [
      { id: 'vol_usman', name: 'Usman Tariq', area: 'G-10, Islamabad', transport: 'Motorbike', availability: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Before iftar (4–7 PM)'], memberships: [{ orgId: 'org_alnoor', status: 'approved', at: ago(60 * 24 * 6) }, { orgId: 'org_madina', status: 'approved', at: ago(60 * 24 * 5) }, { orgId: 'org_rahma', status: 'approved', at: ago(60 * 24 * 5) }] },
      { id: 'vol_sana', name: 'Sana Malik', area: 'F-8, Islamabad', transport: 'Car', availability: ['Fri', 'Sat', 'Sun', 'Afternoon (1–4 PM)', 'Before iftar (4–7 PM)'], memberships: [{ orgId: 'org_alnoor', status: 'approved', at: ago(60 * 24 * 4) }, { orgId: 'org_madina', status: 'approved', at: ago(60 * 24 * 4) }, { orgId: 'org_rahma', status: 'approved', at: ago(60 * 24 * 4) }] },
      { id: 'vol_zainab', name: 'Zainab Hussain', area: 'G-9, Islamabad', transport: 'On foot', availability: ['Sat', 'Sun', 'Before iftar (4–7 PM)'], memberships: [{ orgId: 'org_alnoor', status: 'pending', at: ago(90) }] },
    ],
    admins: [
      { id: 'adm_founder', name: 'Ahmed Sabir', title: 'Founder', level: 'founder' },
      { id: 'adm_fatima', name: 'Fatima Shah', title: 'Sufra operations', level: 'operations' },
    ],
    accounts: DEMO_LOGINS.map((d, i) => ({ id: `acc_${i}`, email: d.email, passwordHash: hashPassword(DEMO_PASSWORD), role: d.role, actorId: d.actorId, createdAt: ago(60 * 24 * 10), isDemo: true })),
    requests,
    contributions,
    tasks,
    issues: [
      {
        id: 'iss_1',
        contributionId: 'con_12',
        raisedBy: 'donor',
        kind: 'Delivered but not confirmed',
        note: 'My brother dropped 20 rolls at the Rahma office at 5:50 PM and handed them to the guard, but the code was never asked for.',
        at: ago(30),
        resolved: false,
      },
    ],
  }
}

export const ROLE_LABEL = { donor: 'Donor', organization: 'Organization', volunteer: 'Volunteer', admin: 'Sufra team' } as const

/** Approximate sector centroids — used only for "near me" sorting. */
export const AREA_COORDS: Record<string, [number, number]> = {
  'G-9': [33.69, 73.03],
  'I-8': [33.668, 73.075],
  'F-11': [33.685, 72.985],
  Saddar: [33.597, 73.05],
  'F-10': [33.695, 73.01],
  'Blue Area': [33.71, 73.06],
  'I-9': [33.658, 73.05],
  'F-7': [33.72, 73.055],
  Pirwadhai: [33.63, 73.03],
}
export function coordsFor(area: string): [number, number] | null {
  const k = Object.keys(AREA_COORDS).find((key) => area.includes(key))
  return k ? AREA_COORDS[k] : null
}
