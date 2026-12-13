# CLAUDE.md

Guidance for Claude (and other coding agents) working in this repository.

## What this is

Sufra coordinates **iftar meal contributions**. Verified masjids, charities and community kitchens post a specific need. Donors each pledge part of it, and the organization confirms what actually arrived with the donor's handover code. Only confirmed meals count as impact.

Built for LaunchGood's **BuildGood Ramadan Buildathon** (Social Good track). Scope is **meals only**: no money, payments or fundraising.

## Hard rules (from the buildathon brief)

- **Do not change the submitted app after the submission deadline (Mon 14 Dec 2026, 09:59 PKT) until winners are announced.** After that point, only docs may change.
- Sample data must be labelled as demonstration data. Keep the demo banner and the "Sample" labels. Never present sample activity as real.
- Never show a successful save before the backend confirms it. Mutations go through `useMutation().run()` in `src/lib/store.tsx`.
- Do not expose the identity or exact address of people receiving food.
- Do not invent research participants, partnerships, testimonials or user feedback.
- Photos illustrate meal types only. Never use them to imply a real organization or partnership.
- Judges must reach the main journey without email verification, OTP or approval waits. The one-tap demo accounts on the login screen must keep working (password `sufra-demo`).

## Commands

```bash
npm install
npm run dev          # Vite dev server
npm test             # 38 domain, account and backend checks (Node 22+, no test framework)
npm run build        # type-check + static build in dist/ (Netlify, Replit, Android all use this)
npm run build:single # one self-contained HTML file in dist-single/ (previews)
npx cap sync android # copy dist/ into the Android project
```

Run `npm test` and `npm run build` before every commit.

## Architecture

- **Stack:** Vite, React 18, TypeScript, Tailwind CSS v4, lucide-react, self-hosted Fontsource fonts (Gabarito, Inter, Gulzar, Noto Nastaliq Urdu). Uses a hash router, so any static host works without rewrites.
- **Business rules:** `src/lib/domain.ts` (requests, contributions, tasks), `src/lib/accounts.ts` (sign-up, login, organization onboarding, volunteer memberships) and `src/lib/founder.ts` (founder-only powers). These are pure functions and are covered by `tests/journey.test.ts`.
- **Roles:**
  - Donor, organization, volunteer, and Sufra team (`admin`).
  - A team member's `level` is `operations` (verification and issues) or `founder` (every permission).
  - The founder's console is `/app/manage` (`src/app/founder.tsx`).
  - "Open as" stores the founder's own session in `Session.founder`, and `AppShell` shows a "Return to founder" bar while it's set.
  - Every founder action re-checks `isFounder` in the domain function, not just in the UI.
- **Backend:** simulated in `src/lib/api.ts` (latency, offline, failure injection, idempotency keys, persisted to `localStorage`). To move to a real backend such as Supabase, replace this one file and keep the domain functions.
- **Seed data:** `src/lib/seed.ts`. Bump `STATE_VERSION` whenever the data shape changes; this reseeds every browser.
- **UI:**
  - `src/site/` is the public website (`#/…`).
  - `src/app/` is the role-based app (`#/app/…`): donor, organization, volunteer, Sufra team, and guest.
  - `src/components/` holds shared components (`ui.tsx`, `Brand.tsx`).
  - `src/art/` holds the photo manifest and the illustration fallback.
- **Brand "The Spread":**
  - Colours:
    - evergreen `#0b3a30`
    - green `#0e5a4a`
    - saffron `#f2a516` (always with ink text, never white)
    - date-brown clay `#5b3423`
    - canvas `#f5f7f6`
  - Tokens live in `src/index.css`.
  - The mark is a 3×2 grid: five white plates and one gold ring, meaning one place still to fill.
- **PWA:** `public/manifest.webmanifest`, `public/sw.js`, `public/icons/`.
- **Android:**
  - `android/` is a Capacitor 7 project (`capacitor.config.json`, app id `org.sufra.app`).
  - Inside the native app, `src/main.tsx` routes to `#/app` and skips the service worker.
  - `.github/workflows/android.yml` builds `Sufra.apk` on every push to `main` and publishes it as the latest GitHub Release.
- **Netlify:** `netlify.toml` (build `npm run build`, publish `dist`, Node 22).

## Conventions

- Mobile first: check 360, 390 and 768 px widths for overflow, and keep touch targets at 44 px or more.
- Accessibility: visible labels, an error summary plus inline errors, focus states, and `prefers-reduced-motion` respected (the motion layer in `index.css` switches off).
- Copy is plain and specific: say what happens next and who confirms it.
- Urdu/RTL covers navigation, hero, calls to action, statuses and meal cards.
- Docs live in `docs/`:
  - `PRODUCT_AND_DESIGN.md`
  - `SUBMISSION.md` (form copy and the judge logins)
  - `DEMO_SCRIPT.md`
  - `AUDIT.md`
