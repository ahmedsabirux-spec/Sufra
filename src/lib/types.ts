export type Role = 'organization' | 'donor'

export type VerificationStatus = 'verified' | 'pending'

export interface Organization {
  id: string
  name: string
  kind: 'Masjid' | 'Charity' | 'Community kitchen'
  area: string // general service area only — never a beneficiary address
  verification: VerificationStatus
  verifiedNote: string // what was checked (sample wording in demo)
  about: string
  servesSince: string
}

export interface Donor {
  id: string
  name: string
  kind: 'Individual' | 'Restaurant' | 'Business'
  area: string
}

export type MealType = 'Packed iftar box' | 'Hot meal (bulk)' | 'Dates & water' | 'Fruit & snacks'
export type Handover = 'Donor drops off' | 'Organization collects' | 'Either'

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
  requirements: string[] // e.g. Halal, Individually packed
  notes: string // public — what the meal should include
  coordination: string // private — only visible to org and donors with an accepted contribution
  createdAt: string
  closed: boolean
  isDemo: boolean
}

export type ContributionStatus =
  | 'pending'
  | 'clarification'
  | 'accepted'
  | 'declined'
  | 'cancelled'
  | 'completed'

export interface ContributionEvent {
  status: ContributionStatus
  at: string
  by: Role
  note?: string
}

export interface Contribution {
  id: string
  requestId: string
  donorId: string
  quantity: number
  foodDescription: string
  preparation: string // how/when prepared and stored — donor-provided, not verified by Sufra
  handover: Handover
  cookedAt: string // HH:MM same day — used for the WHO 2-hour guidance warning
  arrivalTime: string // HH:MM
  donorPhoneNote: string
  safetyAcknowledged: boolean
  status: ContributionStatus
  handoverCode: string | null // generated on acceptance; organization enters it to confirm receipt
  history: ContributionEvent[]
  createdAt: string
  isDemo: boolean
}

export interface AppState {
  version: number
  organizations: Organization[]
  donors: Donor[]
  requests: MealRequest[]
  contributions: Contribution[]
}

export interface Session {
  role: Role
  actorId: string // orgId or donorId
}
