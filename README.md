# Sufra: goodness is better when shared

Sufra coordinates **iftar meal contributions** between food donors and verified masjids, charities and community kitchens:
- organizations post a specific need;
- several donors each pledge part of it;
- the organization confirms what actually arrived using the donor's handover code.

Only confirmed meals count as impact.

**BuildGood Ramadan Global Buildathon · Social Good track** · built 7–13 December 2026.

| | |
|---|---|
| Website | `#/`: landing, explore, request pages, how it works (food safety), organizations, impact, for organizations, privacy and terms, design system |
| App (installable PWA) | `#/app`: separate experiences for **donors**, **organizations**, **volunteers** and the **Sufra team** |
| Docs | [`docs/AUDIT.md`](docs/AUDIT.md) (v1 audit, v1→v2 comparison, issue list) · [`docs/PRODUCT_AND_DESIGN.md`](docs/PRODUCT_AND_DESIGN.md) (personas, IA, states, directions, design system) · [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md) · [`docs/SUBMISSION.md`](docs/SUBMISSION.md) (form copy and checklist) |

## Try it (judges)

Open the site, then use **Sign in** or **Contribute meals** and pick a role and a demo account.
- No passwords, OTPs or approval waits.
- Switch account any time under **Profile → Switch demo account**.
- Tip: open two tabs, one as **Al-Noor Community Masjid** and one as **Ayesha Khan**. Changes sync between them.

| Role | Account | Shows |
|---|---|---|
| Donor | Ayesha Khan · Daastan Kitchen · Noor Caterers · Hamid & Sons | Home, explore, 5-step contribution, tracking, handover code, cancel, reschedule, dispute |
| Organization | **Al-Noor Community Masjid** (verified) · Madina · Rahma | Action queue, 5-step request wizard, review/accept/decline/ask, code confirmation, partial receipt, not received, volunteers, edit/close/cancel |
| Organization | Ummah Youth Collective | **Verification pending**: requests are held from donors |
| Organization | Barakah Street Helpers | **Verification declined**: publishing is blocked |
| Volunteer | Usman Tariq · Sana Malik | Available tasks, accept, picked up, dropped off |
| Sufra team | Fatima Shah | Verification queue, open issues (a seeded delivery dispute), platform overview |

**Main scenario (about 3 minutes)**
1. As **Al-Noor**, go to Requests → **New request** and create a request for 200 meals.
2. As **Ayesha**, open the request, choose **Contribute meals**, pledge 50 and send.
3. As **Al-Noor**, open Contributions and **Accept**.
4. As **Daastan Kitchen**, pledge 75.
5. As **Al-Noor**, accept it, enter each code (shown under "Demo shortcut") and choose **Mark as received**.
6. Open **Our impact**: delivered has risen by exactly 125.

**Demo tools** (Profile → *Demo tools for judges*):
- offline mode
- slow connection
- fail the next save (to test Retry without duplicates)
- session expiry
- reset demo data

## What's real and what's simulated

- **Working end to end:** every action listed above, with validated status changes, capacity holds, conflict detection, idempotent retries, food-safety warnings, privacy rules, PWA install and offline shell, and Urdu/RTL for the main surfaces.
- **Simulated backend:**
  - `src/lib/api.ts` behaves like a remote API: latency, offline, failures, idempotency keys, and re-validation against the latest saved state.
  - It persists to the browser's `localStorage`, so each judge has a private sandbox and data doesn't cross devices.
  - Moving to Supabase or another service only means replacing this one file.
- **Demo data:**
  - All organizations, people and numbers are **fictional**, labelled "Sample", and there's a banner on every page.
  - The impact page separates sample data, data you created in this browser, and real-world verified meals, which are **0**.
- **Not real:**
  - authentication (demo account picker);
  - organization document review (sample states);
  - notifications (shown in the app only);
  - photography (an original illustration set fills every image slot; licensed photos can be dropped into `src/art/photos.ts`).
- **Urdu:** covers navigation, hero, calls to action, statuses and meal cards. Forms and operational screens are still in English.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 31 domain + backend checks (Node 22+)
npm run build    # static site + PWA in dist/
```

**Replit:**
- Set Run to `npm run dev`.
- Deploy as a **Static** deployment: build command `npm run build`, public directory `dist`.
- HTTPS on the deployed URL enables installation ("Add to Home Screen") and the service worker.

## Stack

Vite, React 18, TypeScript, Tailwind CSS v4, lucide-react and self-hosted Fontsource fonts (Gabarito, Inter, Gulzar, Noto Nastaliq Urdu). No runtime backend yet: accounts and data run on a simulated backend in the browser (see docs/SUBMISSION.md).

| Path | What |
|---|---|
| `src/lib/domain.ts` | All business rules as pure functions (tested) |
| `src/lib/api.ts` | Simulated remote API |
| `src/lib/store.tsx` | State, session, network, `useMutation` (never reports success before the save completes) |
| `src/components/` | Design-system components, cards, shared Explore / Request / Impact views |
| `src/site/` | Public website |
| `src/app/` | Role-based app |
| `src/art/` | Illustration set + photo manifest |
| `public/` | Manifest, icons, service worker |
