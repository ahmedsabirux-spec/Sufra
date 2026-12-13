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

## Get it

| | |
|---|---|
| **Web** | **https://sufra-y49k.netlify.app** (open on any phone or laptop; "Add to Home Screen" installs it as an app) |
| **Android** | [Download Sufra.apk](https://github.com/ahmedsabirux-spec/Sufra/releases/latest/download/Sufra.apk): built automatically from `main` by GitHub Actions. On the phone, open the file and allow "Install unknown apps" when asked. |
| **Source** | This repository |

## Try it (judges)

Open the site or the Android app, tap **Log in**, and pick any account under **Demo accounts for judges**. One tap signs you in.
- Every demo account uses the password `sufra-demo`. No email verification, OTP or approval waits.
- You can also browse needs as a guest, or create your own donor, volunteer or organization account.
- Switch account any time under **Profile → Log in as another account**.
- Tip: open two tabs, one as **Al-Noor Community Masjid** and one as **Ayesha Khan**. Changes sync between them.

| Role | Account | Shows |
|---|---|---|
| Donor | Ayesha Khan · Daastan Kitchen · Noor Caterers · Hamid & Sons | Home, explore, 5-step contribution, tracking, handover code, cancel, reschedule, dispute |
| Organization | **Al-Noor Community Masjid** (verified) · Madina · Rahma | Action queue, 5-step request wizard, review/accept/decline/ask, code confirmation, partial receipt, not received, volunteers, edit/close/cancel |
| Organization | Ummah Youth Collective | **Verification pending**: requests are held from donors |
| Organization | Barakah Street Helpers | **Verification declined**: publishing is blocked |
| Volunteer | Usman Tariq · Sana Malik (approved) · Zainab (waiting for approval) | Available tasks from approved organizations, accept, picked up, dropped off, availability |
| Founder | **Ahmed Sabir** (`founder@demo.sufra`) | Every permission: everything the team does, plus **Manage**: pause or restore any account, open the app as any account (with a "Return to founder" bar), change any organization's verification, take down requests, decide volunteer applications, add team members |
| Sufra operations | Fatima Shah | Verification queue, open issues (a seeded delivery dispute), platform overview |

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
  - authentication: accounts and passwords are stored in this browser only (no server yet);
  - organization document review (sample states);
  - notifications (shown in the app only);
  - photography: licensed Freepik photos, bundled in `src/assets/photos/` and credited in the footer; they illustrate meal types, not real organizations.
- **Urdu:** covers navigation, hero, calls to action, statuses and meal cards. Forms and operational screens are still in English.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 38 domain, account and backend checks (Node 22+)
npm run build    # static site + PWA in dist/
```

**Netlify:** *Add new site → Import an existing project → GitHub → Sufra*. `netlify.toml` sets the build (`npm run build`, publish `dist`, Node 22), so just click **Deploy**. Every push to `main` redeploys.

**Android:** the `android/` folder is a Capacitor project that wraps the same web build.
- Every push to `main` runs `.github/workflows/android.yml`, which builds `Sufra.apk` and publishes it as the latest GitHub Release.
- To build locally (needs Android Studio / JDK 21): `npm run build && npx cap sync android && cd android && ./gradlew assembleDebug`.
- The Android app opens straight into the app (`#/app`) rather than the marketing site.

**Replit:** Run `npm run dev`; deploy as **Static** with build `npm run build` and public directory `dist`.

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
| `android/` | Capacitor Android project (icons, splash) |
| `netlify.toml`, `.github/workflows/` | Netlify build settings, Android APK build |
