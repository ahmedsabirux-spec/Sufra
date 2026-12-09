# Sufra v1: design and UX audit

**Scope:**
- The v1 build was rendered at 1440×900, 1280×800, 768×1024, 390×844 and 360×800.
- Pages covered: landing, explore, request detail, demo access, contribute, org dashboard and donor dashboard.
- Each page was used through its real journey in headless Chrome as well as read in code.

Screenshots: `docs/audit-shots/` (v1) and `docs/review-shots/` (v2).

**Limitations named in the brief, checked against v1:**
- Data is in localStorage: **confirmed** (`src/lib/store.tsx`).
- The demo switcher is not real authentication: **confirmed**.
- There is no PWA manifest or service worker: **confirmed**.
- There is no dedicated mobile app: **confirmed**. Mobile is the desktop site with a 3-tab bar added.
- There is no photography: **confirmed**. The only picture is one SVG illustration.
- Repeated white-card layouts: **confirmed**. Twelve kinds of content use the same `Card` (white surface, 1px border, 16px radius).

**Issues found during the audit that the brief didn't list:**
- Fraunces and Inter are loaded from Google Fonts. When that request is blocked or offline, every heading falls back to Georgia or Times, and the brand typeface is lost. This showed up in every audit screenshot.
- The demo-access page is 382px wide at a 360px viewport, so it scrolls sideways.
- On request detail (mobile), the sticky "Contribute meals" bar sits on top of the bottom tab bar. The page's content is covered by two fixed layers.
- Toasts from earlier screens stack over the page content (up to three at once).

## Audit table

| Area | Existing implementation | Problem | Severity | Recommended improvement |
|---|---|---|---|---|
| Brand identity | A logo dot, a woven stripe and the *sufra* SVG, in green and cream. | The idea of a "shared table" shows up only in the hero illustration. Everything else is generic UI, and the woven stripe reads as a dashed border. | High | Make the table the main organizing idea. Each request becomes a table to fill, shown with plates. Use real food imagery (photos, or illustrations until photos can be added) and a stronger wordmark. Use green only for structure and give amber, the warm "giving" colour, a clear role. |
| Landing page | Hero, 3 feature cards, a 4-step strip, 3 request cards, impact teaser and 2 role cards. Everything sits in centred cards on cream. | Each section has the same rhythm and weight, and there's no food, no people and no place. The first screen explains the mechanics but makes no emotional case. It has no "Organizations" section, no final call to action and a footer with only two lines. | High | Editorial structure: a full-bleed hero (the table with a live need), then how it works, live needs, an impact explainer, participating organizations (labelled sample), a final call to action and a full footer. Vary section backgrounds (cream, evergreen, paper) so the page has rhythm. |
| Header/navigation | One header for the marketing site and the app: Explore, My giving, Impact, plus an account chip. A demo banner sits above it. | When signed in, coordinators still see marketing navigation. No role has its own workspace, and volunteers and admins don't exist. On mobile the account chip cuts off the org name ("Al-Noor Community …"). | Critical | Separate the **website** (marketing navigation, Contribute Meals call to action, For Organizations) from the **app** (role navigation: sidebar on desktop, bottom tabs on mobile). Give donors, organizations, volunteers and admins separate navigation. |
| Typography | Fraunces and Inter from Google Fonts. The scale is ad hoc (text-3xl/4xl/xl). | Fonts fail offline, as above. There are no tokens for metadata, captions or numbers. Numbers sometimes use the serif and sometimes don't. Section headings and card titles look too alike. | High | Self-host the fonts. Define a token scale (display, h1–h4, body, label, meta, caption, metric) with tabular numerals for metrics. Plan for Urdu (Noto Nastaliq Urdu, right-to-left). |
| Colour hierarchy | Six brand colours, with amber for the main buttons. | Green is used for structure, links, status *and* the brand, so it carries no particular meaning. Success and "accepted" share a colour, and there's no defined warning or info role. Surfaces are flat. | Medium | Semantic tokens: primary, accent, success, warning, danger and info. Status colour always comes with an icon and a label. Use 3 surface levels (canvas, surface, raised) plus an inverse evergreen band. |
| Visual assets | One SVG illustration. Meal cards have no image. | Donors choose food needs without seeing any food. Every card looks the same, so scanning depends entirely on text. | Critical | Give every meal type an image (photo, or an illustration until photos can be added) with the same treatment: 4:3 crop, 16px corners, warm light. Use the images on cards, request headers, how-it-works and the hero. |
| Discovery experience | A search box, meal-type chips and a "show fully pledged" checkbox. | There are no area, date or sort controls. On mobile the chips wrap onto three lines and push results below the fold. You can't filter for "urgent" or "today". | High | Search, a sort menu (soonest, most needed, nearly complete) and quick filters (Today, Tomorrow, Urgent). Area, meal type and availability move into a filter drawer, shown as a bottom sheet on mobile, with a result count and Clear all. |
| Meal cards | Four badges, title, big number, bar, legend, three metadata rows, tags and a link: about 14 elements. | Too dense. The legend repeats on every card, and three badges compete with the title. Cards are 470px tall, so only one fits on a phone screen. | High | Image on top with the verification badge over it. Then title, organization, "70 of 150 still needed", a slim progress bar, the date and window on one line, and the area. Hide the full legend; it belongs on request detail. |
| Forms | Single-page contribution form with 8 fields. The request form is one long page. | The contribution form is 2,400px long on mobile. Allergens are free text inside "description", so nothing is structured. There's no step-by-step disclosure and no sticky action button. | High | A 4-step contribution wizard (Quantity → Food → Handover → Safety → Review) with a sticky footer action. Allergens become structured checkboxes. Storage method is a selectable field with WHO-based warnings. The org request form becomes a 5-step wizard. |
| Dashboards | Org: 4 stats plus 2 lists. Donor: 3 stats plus 2 lists. | It's not an operational workspace. There are no deadlines, no "today's handovers", no grouping by status, no volunteer management and no quick actions. Stats aren't actionable. | High | Org overview: an action queue first (review, handovers due today, deadlines approaching), then metrics, then requests grouped by status. Donor home: things needing your action, then discovery, then current giving. |
| Contribution tracking | A 3-step stepper (Pledged, Accepted, Delivered) plus an activity log. | There's no "handover scheduled" stage, no partial receipt, no "not received" and no "running late". A donor can't always tell whether they need to act. | High | A five-stage timeline (Pending review → Accepted → Handover scheduled → Received → Completed) with clarification, declined, cancelled and not-received branches. Each stage shows a "What happens next" card naming who acts next. |
| Impact visualization | Three numbers plus per-organization bars. | The numbers are accurate but flat. They don't show meals as plates or tables filled, and the per-organization bars have no scale label. | Medium | A "tables filled" visual (each plate = 10 meals), a pledged → accepted → delivered funnel with definitions, and per-organization rows. Keep the demo-data label. |
| Mobile experience | Responsive desktop site plus 3 tabs. | It isn't an app: two fixed layers clash, there's no installability, page headers are long, and filters and forms aren't built for touch. The demo page scrolls sideways at 360px. | Critical | An installable PWA with its own app shell: compact app header, role-based bottom tabs (max 5), bottom sheets, sticky main action above the tabs, safe-area padding, and offline and loading states. |
| Accessibility | Good basics: skip link, labels, focus ring, contrast checked. | Errors aren't announced (no live region or summary). The stepper conveys meaning by colour plus an sr-only suffix. Chip groups use aria-pressed but there are no radio groups. Toasts cover content. | Medium | An error summary with role="alert", radiogroups for exclusive choices, timeline steps with text status, and toasts that sit clear of fixed UI and dismiss themselves. Retest to WCAG 2.2 AA (focus not obscured, target size). |
| Interaction states | Instant local state changes, toasts for feedback. | No loading, pending, failure or retry states. A double tap can submit twice. "Success" appears without any server confirmation, because there's no server layer. | Critical | An async service layer with latency, offline detection, failure injection, idempotency keys and re-validation when a change is saved. Buttons show a busy state and are disabled while in flight. Success only after the response. Add a network simulator for judges. |

### The most important fixes, in detail

1. **Website and app are the same thing (Critical).**
   - **What's wrong:** every role sees marketing navigation and the same 3 tabs.
   - **Why it matters:** coordinators running iftar on the night need a queue, not a brochure.
   - **Who it affects:** organizations most, then donors.
   - **Replacement:** two shells, plus role-based navigation and home screens in the app.
   - **Outcome:** each role lands on the one thing it needs to do next.

2. **No visual storytelling (Critical).**
   - **What's wrong:** there's no food anywhere.
   - **Why it matters:** giving food is emotional, and images also make scanning faster ("that's the dates-and-water one").
   - **Who it affects:** donors.
   - **Replacement:** an image system that covers every meal type.
   - **Outcome:** trust, warmth and faster choices.

3. **No async states (Critical).**
   - **What's wrong:** everything succeeds instantly.
   - **Why it matters:** on 3G in Pakistan, false success or double submits create real over-supply.
   - **Who it affects:** everyone.
   - **Replacement:** a service layer that doesn't claim success until the save is confirmed.
   - **Outcome:** the app can be trusted on bad connections.

4. **Operational gaps (High).**
   - **What's wrong:** there's no partial receipt, no-show handling, request editing, expiry or volunteer handoff.
   - **Why it matters:** these are normal Ramadan evenings, not rare edge cases.
   - **Who it affects:** organizations and volunteers.
   - **Replacement:** the full state model in `src/lib/domain.ts` v2.
   - **Outcome:** the numbers stay right when plans change.

---

# v1 → v2 comparison (Phase 11 review)

Both versions were rendered at the same five viewports. v2 was then tested with:
- 31 domain and backend checks (`npm test`);
- a browser run of the main scenario on mobile and desktop (`docs/review-shots/`);
- an overflow sweep of 34 screens × 5 viewports;
- axe-core (WCAG 2.0, 2.1 and 2.2 A/AA rules) on every screen at 1440 and 390.

| Criterion | v1 | v2 | Evidence |
|---|---|---|---|
| Visual quality | 2/5. Correct but generic; one illustration; fallback serif when fonts were blocked | 4/5. Art-directed editorial site, a consistent illustration set, self-hosted type | `v1-1440-fold.jpg` vs `v2-1440-landing.jpg` |
| Brand distinction | 2/5. The "shared table" idea appears only in the hero | 4/5. The plate table runs through the hero, cards, request page, wizard and design system | `PlateTable` |
| Content hierarchy | 3/5. Every element carried the same weight | 4/5. The number comes first on cards; queue first, then metrics, on dashboards; "next step" on every contribution | `v2-390-org-contribution.jpg` |
| Information clarity | 3/5. Pledged, accepted and delivered were clear, but who acts next wasn't | 5/5. Every contribution says who acts next and what happens | `nextStep.ts` |
| Navigation | 2/5. One shared header for every role | 4/5. Separate site and app; role-based sidebar or tabs with action badges | `AppShell.tsx` |
| User task completion | 4/5. The happy path worked | 5/5. Happy path plus clarification, cancel, decline, partial, not received, reschedule, volunteer and dispute, all through the UI | `e2e` run |
| Mobile usability | 2/5. Two fixed bars overlapped; horizontal scroll at 360; a 2,400 px form | 4/5. App-style tabs, sticky actions above the tab bar, bottom sheets, 5-step wizard, 0 overflow at 360 | sweep |
| Accessibility | 3/5. Good basics, but no error announcements | 4/5. 0 axe violations; error summaries with role=alert; real inputs behind every chip; focus trap in sheets; reduced motion | axe |
| Error handling | 1/5. No async states; instant "success" | 5/5. Latency, offline, server error with Retry, idempotency, conflict detection, nothing shown as saved until it is | `api.ts` |
| Responsiveness | 3/5 | 5/5. Clean at 1440, 1280, 768, 390 and 360 | sweep |
| Functional completeness | 3/5. Donor and organization only | 4/5. Donor, organization, volunteer and admin; PWA; partial Urdu | — |

**Where v2 is not better or still falls short:**
- Photography is still illustration-only (see the issue list).
- The website is longer than v1's, so first-time visitors scroll more before reaching the live needs.
- Urdu covers only navigation, hero, statuses and meal cards.
- On partly translated screens, English lines align left inside the right-to-left layout.

## Final issue list

| # | Issue | Severity | Status |
|---|---|---|---|
| 1 | On a failed save, Retry saved the pledge but didn't navigate; the donor stayed on the review step | Critical | **Fixed**: success handling now runs on retries too (`onSuccess`) |
| 2 | Explore controls overflowed at 768–1440 (`w-full` overrode `w-auto`) | High | **Fixed** |
| 3 | Grid sections overflowed at 360 when they held long badges | High | **Fixed**: global `.grid > * { min-width: 0 }` |
| 4 | Urdu mode set Latin text in Nastaliq and reordered numbers in mixed lines | High | **Fixed**: per-script font stack and `unicode-bidi: plaintext` per paragraph |
| 5 | `?role=` deep link showed role choice instead of the demo accounts | Medium | **Fixed** |
| 6 | Duplicate "Review this pledge" heading; truncated timeline labels at 360 | Medium | **Fixed** |
| 7 | axe: `dt`/`dd` not in a valid list; `aria-label` on a role-less div | Medium | **Fixed** |
| 8 | Toasts covered the mobile app header | Low | **Fixed**: moved below the header |
| 9 | No real photography | High | **Open**: this environment can't download from the stock CDN; photo slots are ready (`src/art/photos.ts`) |
| 10 | No shared backend: data lives per browser | High | **Open by design for the buildathon**: `api.ts` simulates a remote API; swapping it for Supabase only touches that file |
| 11 | Demo sign-in instead of real authentication | Medium | **Open**: production needs phone OTP plus document upload for organizations |
| 12 | Urdu coverage is partial | Low | **Open** |
| 13 | A failed save shows both an inline message and a toast with Retry | Low | **Accepted**: the inline message stays and the toast carries the Retry |
