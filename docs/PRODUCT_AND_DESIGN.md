# Sufra v2: product structure, brand and design system

## 1. People and their jobs

| Role | Who (sample accounts) | Job to be done | What they need first |
|---|---|---|---|
| **Food donor** | Home cook (Ayesha), restaurant (Daastan Kitchen), caterer (Noor Caterers), business (Hamid & Sons) | “When I can cook or buy extra iftar meals, I want to give them where they are genuinely needed, in an amount I can manage, and know they arrived.” | Verified needs nearby, clear requirements, a safe partial pledge, private handover details, proof of receipt. |
| **Organization coordinator** | Masjid (Al-Noor), community kitchen (Madina), charity (Rahma) | “When iftar is a few hours away, I want to know exactly what’s coming, from whom and when, so I can feed everyone without over-supply or waste.” | A queue of decisions, today’s handovers in time order, volunteers for collection, confirmed counts for the committee. |
| **Volunteer** | Usman (motorbike), Sana (car) | “When I have an hour before iftar, I want a clear pickup → drop-off task I can finish safely.” | Available tasks by area, private instructions only after accepting, two big buttons. |
| **Sufra team (admin)** | Fatima, operations | “I want only real organizations receiving food, and disputes resolved fairly.” | Verification queue, open issues, platform health. |
| **People receiving meals** | — | Never use the app. | Never named, photographed or located. Only an organization’s general area is public. |

## 2. Information architecture

**The website and the app are separate shells.**

**Website** (marketing navigation and footer). It builds trust and explains the product.
```
Home ─ Explore meals ─ How it works (+ food safety, FAQ) ─ Organizations ─ Our impact
     └ For organizations (verification) ─ Request detail ─ Privacy & terms ─ Design system
Primary CTA: Contribute meals · Secondary: For organizations · Sign in → app
```

**App** (`#/app`, installable PWA). Each role gets its own navigation: a sidebar of 5 or fewer items on desktop, a bottom tab bar on mobile.

| Donor | Organization | Volunteer | Sufra team |
|---|---|---|---|
| Home | Overview | Tasks | Overview |
| Explore | Requests | Explore | Verification |
| My giving | Contributions | Profile | Issues |
| Impact | Distribution |  | Profile |
| Profile | Profile |  |  |

Tab badges count only items that need *this* person to act. Examples: a donor's open clarification, or a coordinator's pledges to review plus unconfirmed past handovers.

## 3. Core flow and state model

**Main flow:** Organization publishes → donor discovers → donor pledges (held against capacity) → organization accepts (code issued, private details released) → handover is scheduled (drop-off, organization collects, or a volunteer collects) → organization confirms with the code (full or partial) → impact is counted.

**Contribution states:**

| From | Action | To |
|---|---|---|
| pending | clarify | clarification |
| clarification | reply | pending |
| pending or clarification | accept | accepted |
| pending or clarification | decline (reason required) | declined |
| pending, clarification or accepted | cancel (reason required once accepted) | cancelled |
| accepted | complete (code; partial amount needs a note) | completed |
| accepted | not received (note required) | not_received |

Messages, reschedules, volunteer updates, failed code attempts, edits to the request and reported issues are logged as events. They don't change the state.

**Request states:**

| State | Meaning |
|---|---|
| held | The organization isn't verified yet; hidden from donors. |
| open | Accepting pledges. |
| fully-pledged | Every meal is pledged, but some pledges are still under review. |
| fulfilled | Every meal is accepted or received. |
| delivered | Every meal is received. |
| closed | Closed to new pledges by the organization. |
| cancelled | Cancelled; live pledges are released with the reason. |
| expired | The date has passed. |

**Capacity:** pending, clarification and accepted pledges hold their full quantity. A completed pledge holds only what was received. Declined, cancelled and not-received pledges release everything they held.

## 4. Visual direction (v3, locked: G)

v2 compared two directions (A · Shared Table and B · Community in Motion) and shipped A. For v3, ten new
typography-only directions (A–J) were made, three were applied to the real product (A, G and I), and **G** was
locked. The full brief for G is in [ROUND-2-CONTEXT.md](ROUND-2-CONTEXT.md).

**Premise.** Today iftar offers arrive as scattered WhatsApp forwards — the same messages repeated, out of order.
Sufra turns that chatter into one calm, legible statement of need.

**Invariants**
- Disorder above, order below. Activity, notifications and sample messages are small, italic and slate; decisions are
  large, upright and aligned.
- Green is used only for what is still needed and for the next action.
- No illustration, icon family or SVG. Type, flat colour, hairlines and whitespace carry the interface. Directional and
  confirming marks (→ ✓ × + −) are typed glyphs.
- Urdu is set in Gulzar Nastaliq and is never italic.

## 5. Design system (live at `#/design-system`)

**Colour**
- Ink `#121417` (statements, body, received marks), slate `#5E6875` (chatter, meta), green `#146C43` (remaining need
  and action; white text on it 6.4:1).
- Surfaces: canvas `#F3F5F7`, surface `#FFFFFF`, sunken `#E7EBEF`, line `#DDE2E7`.
- Semantic: warning `#8A4B00`, danger `#A3271B`, info `#2F4F78`, each on a soft tint (all ≥ 5.8:1).
- Progress marks: black = received, green = accepted, grey = awaiting review, pale = still needed. Status is never colour
  alone; every pill carries a word.

**Type**
- Schibsted Grotesk (variable, roman + italic; SIL OFL 1.1) for all Latin text and numbers.
- Gulzar (SIL OFL 1.1) for Urdu, loaded only for Arabic-script code points.
- Both self-hosted in `src/assets/fonts/` with licences beside them.
- Tokens: `t-display`, `t-statement`, `t-hero`, `t-h1`–`t-h3`, `t-title`, `t-body`, `t-lead`, `t-small`, `t-label`,
  `t-chatter`, `t-need`, `t-meta`, `t-caption`, `t-metric`.

**Shape and space**
- 4 px spacing scale; radius 10 for buttons and inputs, 14 for cards, 18 for panels; hairline borders instead of shadows.
- Image slots are typeset plates (`<Art>`): chatter above, one upright word below, with the Urdu name. Licensed photos
  can replace them through `src/art/photos.ts`.

**Components** are unchanged from v2 in behaviour (`Button`, `ChoiceGroup`, `QuantityStepper`, `ContributionPill`,
`RequestPill`, `MealMeter`, `PlateTable` — now a row of marks — `Metric`, `MealCard`, `ContributionCard`,
`IncomingCard`, `RequestRow`, `OrgCard`, `TaskCard`, `Sheet`, `Toasts`, `Callout`, `ErrorSummary`, `EmptyState`,
`SkeletonList`, `NetworkBanner`, `AppPage`, `StickyActions`).

**Motion:** rise on step change, pop on the pledge confirmation, marks filling in sequence. Disabled under
`prefers-reduced-motion`.

## 6. Imagery direction

**Treatment**
- 4:3 on cards, 16:9 or 21:8 on request headers, 16:7 in coordinator sidebars.
- 22–28 px radius.
- Food as the focal point, warm top-left light.
- No faces of people receiving meals, and nothing that implies a real organization.

**Current state**
- Every slot renders an original illustration from one consistent set: `box`, `dates`, `deg`, `fruit`, `kitchen`, `volunteer`, `handover`, `table`.
- Licensed photography (Freepik Premium via Magnific) can replace any slot in `src/art/photos.ts`.
- It isn't bundled yet because this build environment can't download from the stock CDN.

## 7. Real-world scenarios handled

**Requests**
- no pledges yet
- partial fulfilment
- fully pledged
- fulfilled
- delivered
- closed
- cancelled (live pledges cascade, with the reason)
- expired
- held (organization unverified)
- verification declined (publishing blocked)
- edited after pledges (donors flagged; quantity can't drop below what's firm or awaiting review)
- quantity increased (pledging reopens)
- closing soon / urgent

**Donors**
- invalid, zero or decimal quantity
- more than what remains
- race with another donor (conflict caught on save; the form returns to quantity with the current number)
- abandoned form (draft restored)
- double submit (idempotency key, button locked while saving)
- cancel before or after acceptance (meals released; reason required after acceptance)
- running late (reschedule; times outside the window need a note)
- can't meet requirements (flagged to the organization with an explanation)
- clarification round-trip
- disputing "not received"

**Delivery**
- correct code
- wrong code (attempts counted; locked after 5)
- partial receipt (note required; the rest returns to the request)
- not received
- handover window passed (overdue queue)
- volunteer no-show (reopen the task)
- duplicate confirmation (rejected)

**Food safety (from WHO Five Keys)**
- required: cooked-at time, storage method and allergens
- blocking error: cooked food at room temperature for more than 2 hours
- warning: cooking more than 4 hours ahead; "shelf-stable" chosen for a cooked meal
- vague descriptions are rejected
- Sufra never claims to certify food

**Connectivity**
- simulated latency, slow-connection mode, offline mode (saved data stays readable; writes fail with nothing saved) and a forced server error with Retry
- success is never shown before the save completes
- updates sync between tabs
- service worker caches the app shell

**Privacy**
- general area only
- private instructions shared only with accepted donors and assigned volunteers
- donor notes shared only with the receiving organization
- no beneficiary data fields
- "near me" location is used once, in the browser only; if permission is denied, an area-filter fallback is offered

**Empty and exceptional states**
- no requests, no results, no contributions, no tasks, no issues
- offline, session expired, location denied
- organization not verified or declined
- request fulfilled, invalid or inaccessible request, wrong role
