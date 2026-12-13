export type Role = 'donor' | 'organization' | 'volunteer' | 'admin'

export type VerificationStatus = 'verified' | 'pending' | 'declined'

export interface Organization {
  id: string
  name: string
  kind: 'Masjid' | 'Charity' | 'Community kitchen'
  area: string // general service area only — never a beneficiary address
  verification: VerificationStatus
  verifiedNote: string
  about: string
  servesSince: string
  coordinator: string
  tone: string // avatar colour
  isDemo: boolean
  /** Onboarding details (registration flow). Documents are file references only; files stay private. */
  contactPhone?: string
  regNumber?: string
  documents?: OrgDocument[]
  submittedAt?: string
}

export interface OrgDocument {
  id: string
  kind: 'Registration certificate' | 'Letter on letterhead' | 'Premises photo'
  fileName: string
  sizeKb: number
  uploadedAt: string
}

export type MembershipStatus = 'pending' | 'approved' | 'declined'
export interface Membership {
  orgId: string
  status: MembershipStatus
  at: string
  note?: string
}

/** A sign-in identity. In this demo environment accounts live in the simulated backend in this browser. */
export interface Account {
  id: string
  email: string
  passwordHash: string
  role: Role
  actorId: string
  createdAt: string
  isDemo: boolean
  /** Set by the founder: the account can't log in until restored. */
  paused?: { at: string; reason: string }
}

export interface Donor {
  id: string
  name: string
  kind: 'Individual' | 'Restaurant' | 'Business' | 'Caterer'
  area: string
  about: string
}

export interface Volunteer {
  id: string
  name: string
  area: string
  transport: 'Motorbike' | 'Car' | 'On foot'
  availability?: string[]
  memberships?: Membership[]
}

export interface Admin {
  id: string
  name: string
  title: string
  /** founder: every permission, including team, accounts and acting on behalf of any account. operations: verification and issues. */
  level: 'founder' | 'operations'
}

export type MealType = 'Packed iftar box' | 'Hot meal (bulk)' | 'Dates & water' | 'Fruit & snacks'
export type Handover = 'Donor drops off' | 'Organization collects' | 'Either'
export type RequestState = 'active' | 'closed' | 'cancelled'

export interface RequestEvent {
  at: string
  kind: 'created' | 'edited' | 'quantity' | 'closed' | 'cancelled' | 'reopened'
  note?: string
}

export interface MealRequest {
  id: string
  orgId: string
  title: string
  mealType: MealType
  mealsNeeded: number
  date: string // YYYY-MM-DD
  windowStart: string // HH:MM
  windowEnd: string // HH:MM
  handover: Handover
  area: string
  dietary: string[] // Halal, Vegetarian, Nut-free…
  packaging: string[] // Individually packed, Sealed water…
  notes: string // public
  coordination: string // private — org + accepted donors + assigned volunteers only
  state: RequestState
  stateNote?: string
  createdAt: string
  updatedAt: string
  events: RequestEvent[]
  isDemo: boolean
}

export type ContributionStatus =
  | 'pending'
  | 'clarification'
  | 'accepted'
  | 'declined'
  | 'cancelled'
  | 'completed'
  | 'not_received'

export type Storage = 'Kept hot (above 60°C)' | 'Chilled (below 5°C)' | 'Sealed, shelf-stable' | 'Room temperature'

export type EventKind = 'status' | 'message' | 'reschedule' | 'issue' | 'volunteer' | 'code-failed' | 'request-changed'

export interface ContributionEvent {
  kind: EventKind
  status: ContributionStatus // status after the event
  at: string
  by: Role
  note?: string
}

export interface Issue {
  id: string
  contributionId: string
  raisedBy: Role
  kind: 'Food not received' | 'Delivered but not confirmed' | 'Food quality concern' | 'No-show' | 'Other'
  note: string
  at: string
  resolved: boolean
  resolution?: string
}

export interface Contribution {
  id: string
  requestId: string
  donorId: string
  quantity: number
  receivedQuantity: number | null // set on completion; may be less than quantity (partial delivery)
  foodDescription: string
  allergens: string[] // e.g. ['Nuts'] or ['None declared']
  storage: Storage
  preparation: string
  meetsRequirements: boolean
  requirementNote: string
  handover: Handover
  cookedAt: string // HH:MM
  arrivalTime: string // HH:MM
  donorNote: string
  safetyAcknowledged: boolean
  status: ContributionStatus
  handoverCode: string | null
  codeAttempts: number
  history: ContributionEvent[]
  createdAt: string
  requestChangedSincePledge: boolean
  isDemo: boolean
}

export type TaskStatus = 'open' | 'assigned' | 'picked_up' | 'dropped_off' | 'cancelled'

export interface VolunteerTask {
  id: string
  contributionId: string
  requestId: string
  orgId: string
  volunteerId: string | null
  status: TaskStatus
  pickupArea: string
  dropArea: string
  date: string
  pickupTime: string
  instructions: string // private until assigned
  history: { at: string; status: TaskStatus; note?: string; by: Role }[]
  isDemo: boolean
}

export interface AppState {
  version: number
  organizations: Organization[]
  donors: Donor[]
  volunteers: Volunteer[]
  admins: Admin[]
  requests: MealRequest[]
  contributions: Contribution[]
  tasks: VolunteerTask[]
  issues: Issue[]
  accounts: Account[]
}

export interface Session {
  role: Role
  actorId: string
  /** Set while the founder is viewing the app as another account; holds the founder's own session to return to. */
  founder?: { role: 'admin'; actorId: string }
}
