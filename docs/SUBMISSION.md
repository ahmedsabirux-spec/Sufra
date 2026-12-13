# BuildGood submission — Sufra (copy into the form)

**Deadline:** Sun 13 Dec 2026, 11:59 PM EST = **Mon 14 Dec, 9:59 AM Pakistan time**. After submitting, do not change the app or the code until winners are announced (judges check).

## Checklist (from the BuildGood FAQ)
- [x] **Public live link** — Netlify, deployed from GitHub on every push: https://sufra-y49k.netlify.app
- [ ] **Demo video ≤ 4 minutes** — follow `docs/DEMO_SCRIPT.md` (timed to 4:00). Upload to YouTube (unlisted) or Loom.
- [x] **Code link** — https://github.com/ahmedsabirux-spec/Sufra (Android APK under Releases).
- [x] **Test account** — one-tap demo accounts on the login screen, password `sufra-demo` (see "How judges get in").
- [ ] **Tools used** — list below.
- [ ] **Social Reach (optional bonus)** — links to public posts plus their numbers.

## Track
Social Good

## Project name
Sufra — iftar meals, coordinated

## One-line pitch
Masjids and kitchens post exactly how many iftar meals they need; donors pledge part of it; a handover code confirms each meal actually reached the table.

## Problem
Every Ramadan, people want to give iftar meals, but organizations coordinate offers through scattered WhatsApp messages. Some evenings get 300 boxes for 150 people, others get none. Donors never learn whether their food arrived, and organizations can't report honest numbers.

## What Sufra does
1. A verified masjid, charity or community kitchen posts a specific need: meal type, quantity, date, handover window, dietary and food-safety requirements.
2. Donors (families, restaurants, caterers) pledge part of it — 10 meals or 100. Sufra holds each pledge against the remaining need, so nobody over-gives.
3. The organization accepts pledges that fit. The donor gets private drop-off details and a 4-digit handover code. A volunteer can collect if the donor can't deliver.
4. At the door, the organization enters the code. Only then do the meals count. Partial receipts count only what arrived; no-shows are recorded.
5. Donors, organizations and the public see pledged, accepted and delivered kept separate — impact is never inflated.

## Who it helps (reach × depth)
- **Reach:** one coordinator can manage many donors per evening; any masjid or kitchen can join after verification. It works on any phone as an installable app, in English and Urdu, and keeps working on weak connections.
- **Depth:** fewer wasted and missing meals each evening, safer food (allergen, cooking-time and storage checks with a 2-hour warning), and donors who know their meal reached someone.

## How judges get in
No waiting for email or approval: every demo account is pre-verified. Password for all: **sufra-demo**

| Role | Email | What to try |
|---|---|---|
| Donor | ayesha@demo.sufra | Pledge part of a need, see the handover code once accepted |
| Organization | alnoor@demo.sufra | Post a need, accept pledges, confirm with the code, approve volunteers |
| Organization (pending) | ummah@demo.sufra | See what an unverified organization can and can't do |
| Volunteer | sana@demo.sufra | Take a collection task, mark picked up and dropped off |
| Volunteer (awaiting approval) | zainab@demo.sufra | No tasks until Al-Noor approves |
| Founder | founder@demo.sufra | Every permission. **Manage**: pause or restore accounts, open the app as any account, change any organization's verification, take down requests, decide volunteer applications, add team members |
| Sufra operations | fatima@demo.sufra | Review an organization's documents, verify or decline |

The sign-in screen also lists every demo account as a one-tap button.

Or start as a guest: the app opens on live needs. Pledging asks you to create an account, then returns you to the same request.

New accounts work too: donors and volunteers sign up in one screen; organizations register in four steps (details, service area, documents, review) and wait for the Sufra team.

To start fresh: Profile → **Demo tools for judges** → **Reset demo data**.

All organizations, people and numbers are labelled sample data. No real recipients' identities or addresses are shown.

## Tools used
Netlify (hosting), GitHub Actions (Android build), Capacitor (Android app), Claude by Anthropic (design and code assistant), React 18, TypeScript, Vite, Tailwind CSS v4, lucide-react icons, Fontsource fonts (Gabarito, Inter, Gulzar, Noto Nastaliq Urdu), free-licence stock photos from Freepik, Playwright and axe-core (testing). No paid APIs; data stays in the browser for the demo.

## What's next
Move accounts and data to Supabase (auth, Postgres with row-level security, private document storage) so everything syncs across devices; email and push notifications; a store release for Android and iOS.

## Live link
https://sufra-y49k.netlify.app

Android app: https://github.com/ahmedsabirux-spec/Sufra/releases/latest/download/Sufra.apk

## Video link
<paste after uploading>

## Code link
https://github.com/ahmedsabirux-spec/Sufra
