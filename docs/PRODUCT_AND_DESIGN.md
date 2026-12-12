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

## Brand v3: "The Spread" (current)

The logo is a sufra cloth seen from above with six places: five set, one open (a saffron ring). The same grid is the progress indicator on every request: filled places are accepted meals, rings are pledged, dashed places are still needed. Colour: Sufra green #0E5A4A, saffron #F2A516 (only what is still needed and the main action), date brown #5B3423, white surfaces and grey neutrals. Type: Gabarito for headings, numbers and buttons; Inter for reading; Gulzar and Noto Nastaliq Urdu for Urdu. Sections 4 and 5 below record the v2 direction it replaced.

## 4. Two visual directions

![Direction boards](directions/directions.jpg)

| Criterion | A · Shared Table | B · Community in Motion |
|---|---|---|
| Brand relevance | ●●● The sufra itself becomes the interface: plates, runner, cloth | ●○○ Abstract dots, could belong to any network |
| Trust | ●●● Calm, editorial, food-first | ●●○ Energetic, but a public activity feed exposes donors |
| Visual distinction | ●●● A warm serif and the table metaphor are rare in charity UI | ●●○ Distinctive, but close to fintech or startup styling |
| Usability | ●●● Light grounds, easy to read in long forms | ●●○ Large dark fields tire the eye in long tasks |
| Responsiveness | ●●● | ●●○ The rotated grid crops on phones |
| Accessibility | ●●● All text pairs AA or better | ●●○ Amber-on-green labels sit close to the AA limit at small sizes |
| Build feasibility | ●●● | ●●● |

**Choice: A.** From B we kept two things:
- the plate grid as a data visual (`PlateTable`, where each plate is N meals);
- its number-led rows for coordinator screens (`RequestRow`).

## 5. Design system (live at `#/design-system`)

**Colour**
- **Brand:** evergreen `#153B33` (structure), green `#1F5D4E` (primary), amber `#E8A94A` (the act of giving; ink text only), clay `#9A4A22` (food warmth, urgency).
- **Surfaces:** canvas `#F7F3E8`, surface `#FFFDF8`, sunken `#EFE8D6`.
- **Text:** ink `#252B28`, ink-2 `#4D5651`, ink-3 `#5E6762`.
- **Semantic:** success `#1E6B45`, warning `#8F4F00`, danger `#A23B2A`, info `#2B4C7E`, each with a soft tint.
- Every text pair is AA or better; the measured ratios are on the design-system page. Status always pairs a colour with an icon and a word.

**Type**
- Fraunces Variable (SOFT and opsz axes) for display, headings and metrics, with tabular lining numerals.
- Inter Variable for the interface.
- Noto Nastaliq Urdu for اردو, with a per-script font fallback.
- All fonts are self-hosted, so they work offline and when Google Fonts is blocked (v1 lost its typeface there).
- Tokens: `t-display`, `t-hero`, `t-h1`–`t-h3`, `t-title`, `t-body`, `t-lead`, `t-small`, `t-label`, `t-meta`, `t-caption`, `t-metric`.

**Space, radius, elevation and icons**
- Spacing is a 4 px scale.
- Radius: 12 inputs, 16 list items, 22 cards, 24–28 panels, pills for buttons and chips.
- Shadows: three levels (card, hover, sheet).
- Icons: Lucide only, at 16, 20, 22 and 24 px.

**Components**
- **Actions and controls:** `Button` (give / primary / secondary / ghost / quiet / danger / inverse, with a loading state), `ChoiceGroup` (real checkboxes or radios styled as chips), `QuantityStepper`.
- **Status and progress:** `ContributionPill`, `RequestPill`, `VerifiedMark`, `MealMeter`, `PlateTable`, `Metric`.
- **Cards:** `MealCard` (image-led discovery), `ContributionCard` (status plus next step), `IncomingCard` (coordinator queue), `RequestRow`, `OrgCard`, `TaskCard`. These are deliberately different shapes for different jobs.
- **Feedback and overlays:** `Sheet` (bottom sheet on phones, dialog on desktop, with focus trap), `Toasts` (with a Retry action), `Callout`, `ErrorSummary` (role="alert", focused on submit), `EmptyState` (illustrated), `SkeletonList`, `NetworkBanner`.
- **Layout:** `AppPage` and `StickyActions`.

**Motion:** rise on step change, pop on the pledge confirmation, staggered plates filling up, and the meter animating its width. Everything is disabled under `prefers-reduced-motion`.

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
