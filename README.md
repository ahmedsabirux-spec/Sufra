# Sufra: goodness is better when shared

Sufra coordinates **iftar meal contributions** between donors and verified community organizations (masjids, charities and community kitchens).
Organizations post a specific need, several donors each pledge part of it, and the organization confirms what actually arrived.

**BuildGood Ramadan Global Buildathon · Social Good track** · built 7–13 December 2026.

---

## Try it (judges)

No passwords, email checks or approval waits. Open the app → **Try the demo** (top right) → pick a role.

| Role | Demo account | Use it to |
|---|---|---|
| Organization | **Al-Noor Community Masjid** (verified) | Post a request, accept or decline pledges, confirm delivery |
| Organization | Madina Welfare Kitchen, Rahma Food Trust | Same; has a pending clarification and an accepted pledge |
| Organization | Ummah Youth Collective | Shows the **verification pending** state |
| Donor | **Ayesha Khan** (individual) | Find needs, pledge meals, see the handover code |
| Donor | Daastan Kitchen (restaurant), Hamid & Sons (business) | A second donor for partial fulfilment |

**Fastest test (about 3 minutes):**
1. Sign in as **Al-Noor** and select **New meal request**. Request 200 meals and publish.
2. Switch to **Ayesha**, then Explore, open the request and select **Contribute meals**. Enter 50, review and confirm.
3. Switch to **Al-Noor**, open the contribution under *Needs your review* and select **Accept**. The progress bar now shows 50 accepted and 150 still needed.
4. On the same page, enter the handover code (a demo shortcut shows it) and select **Mark as received**.
5. Open **Impact**. *Meals delivered* has gone up by exactly 50.
6. Switch to **Daastan Kitchen** and pledge the remaining 150. The request becomes **Fully pledged**.

Tip: open two tabs, one for each role. Changes sync between tabs. **Reset** in the top bar restores the sample data.

## What's real and what's simulated

- **Fully working:** request creation, discovery and filters, partial pledges, capacity reservation, accept, decline, ask a question, reply, cancel, close a request, handover-code completion, dashboards and impact. Every status change is validated.
- **Demo data:** all organizations, donors and numbers are **fictional sample data**. A banner on every page says so, and seeded items are tagged *Sample*.
- **Simulated: data is stored in the browser's localStorage** (no backend). Each judge gets a private sandbox. Data doesn't sync between devices.
- **Simulated: verification.** The verification badges are sample states. No real review process exists yet.
- **Simulated: sign-in** is a demo account picker, not real authentication.
- **Not built:** notifications (status is shown in the app), volunteer tasks, Urdu interface, AI-assisted entry, payments.

## How it works

- **Need-based giving:** a request says what is needed (type, quantity, date, handover window and general area).
- **Collective fulfilment:** a pledge *reserves* meals while it waits for review, so donors can't over-give. Declined or cancelled pledges release their meals.
- **Transparent completion:** contributions move from Pledged to Accepted to Delivered. When a pledge is accepted the donor gets a 4-digit **handover code**. The organization enters it at handover, and only then does the pledge count as **delivered impact**. Delivered is a final status, so nothing is counted twice.

Contribution statuses:
```
pending ──accept──▶ accepted ──complete(code)──▶ completed
   │  ╲clarify▶ clarification ─reply▶ pending
   ├─decline──▶ declined
   └─cancel───▶ cancelled   (also from clarification / accepted)
```

**Privacy and trust**
- Only a general service area is public.
- Exact handover instructions are visible only to the organization and to donors it has accepted.
- No beneficiary data is collected.
- Donors confirm six food-handling practices adapted from the [WHO Five Keys to Safer Food](https://www.who.int/activities/promoting-safe-food-handling/five-key-to-safer-food).
- Donors enter a cooked-at time, and Sufra warns them when more than 2 hours would pass before handover.
- Sufra doesn't certify food safety.

## Run locally / on Replit

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 23 checks of the main journey and edge cases (Node 22+)
npm run build      # static site in dist/
```

**Replit:** import this repo. Set Run to `npm run dev`. To deploy, use **Static deployment** with build command `npm run build` and public directory `dist`.
Routing uses hash URLs (`/#/explore`), so deep links work on any static host with no server rewrites.

## Stack

Vite, React 18, TypeScript, Tailwind CSS v4 and lucide-react icons.
- `src/lib/domain.ts` holds the core logic as pure functions (no React): quantities, transitions, validation and impact.
- `tests/journey.test.ts` checks that logic.

## Design

- **Palette:** evergreen `#153B33` and deep green `#1F5D4E` on warm cream `#F7F3E8`, with an amber `#E8A94A` accent.
  - Amber buttons use charcoal text (7:1 contrast) because white on amber fails (2.06:1).
  - All text pairs are WCAG AA or better.
- **Type:** Fraunces for headings and Inter for UI text.
- **Motif:** the *sufra*, the shared floor cloth. It appears as a woven stripe under the header, and in the hero illustration filled plates show meals committed and empty plates show meals still needed.
- **Accessibility:**
  - visible focus rings and a skip link
  - 44px touch targets
  - labelled fields, with errors shown next to each field and focus moved to the first error
  - progress bars described in text (meaning never relies on colour alone)
  - reduced-motion support
  - mobile bottom navigation

## Build log

The commit history in this repo is the record of the build week.
