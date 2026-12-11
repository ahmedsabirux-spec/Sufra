import { ArrowRight, BadgeCheck, ClipboardCheck, FileCheck2, ShieldCheck, Thermometer, Droplets, Hand, Flame, Sprout, Users, Lock } from '../components/icons.tsx'
import { useStore } from '../lib/store.tsx'
import { href } from '../lib/router.tsx'
import { ExploreView } from '../components/ExploreView.tsx'
import { RequestView } from '../components/RequestView.tsx'
import { ImpactView } from '../components/ImpactView.tsx'
import { OrgCard, ExternalLink } from '../components/cards.tsx'
import { Callout, EmptyState, LinkButton } from '../components/ui.tsx'
import { Art } from '../art/MealArt.tsx'
import { HowSteps } from './Landing.tsx'

function Page({ eyebrow, title, lead, children, wide }: { eyebrow?: string; title: string; lead?: React.ReactNode; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`mx-auto px-5 py-10 sm:px-8 lg:py-14 ${wide ? 'max-w-[1240px]' : 'max-w-[1040px]'}`}>
      {eyebrow && <p className="t-eyebrow">{eyebrow}</p>}
      <h1 className="mt-2 t-hero text-evergreen">{title}</h1>
      {lead && <div className="mt-4 max-w-2xl t-lead text-ink-2">{lead}</div>}
      <div className="mt-9">{children}</div>
    </div>
  )
}

export function ExplorePage() {
  return (
    <Page wide eyebrow="Explore meals" title="Iftar meals needed near you" lead="Every card is a real need posted by a verified organization (sample data in this demo). Give the whole amount or just part of it.">
      <ExploreView base="" />
    </Page>
  )
}

export function RequestPage({ id }: { id: string }) {
  return (
    <div className="mx-auto max-w-[1240px] px-5 py-6 sm:px-8 lg:py-10">
      <a href={href('/explore')} className="mb-4 inline-flex min-h-11 items-center gap-1.5 t-label text-green hover:underline">
        <ArrowRight className="size-4 rotate-180 rtl:rotate-0" aria-hidden /> All meal needs
      </a>
      <RequestView id={id} base="" />
    </div>
  )
}

export function OrganizationsPage() {
  const { state } = useStore()
  const verified = state.organizations.filter((o) => o.verification === 'verified')
  return (
    <Page wide eyebrow="Organizations" title="The masjids and kitchens setting the table" lead="Every organization is reviewed by the Sufra team before donors can see its requests. These are fictional sample organizations — Sufra has no real partnerships yet.">
      <div className="grid gap-5 md:grid-cols-3">
        {verified.map((o) => (
          <div key={o.id} id={o.id} className="scroll-mt-28">
            <OrgCard org={o} />
          </div>
        ))}
      </div>
      <div className="mt-10">
        <Callout tone="neutral" title="Why some organizations aren’t listed" action={<LinkButton href={href('/for-organizations#verification')} variant="secondary" size="sm">How verification works</LinkButton>}>
          Organizations awaiting verification, or whose verification was declined, don’t appear publicly and can’t receive pledges.
        </Callout>
      </div>
    </Page>
  )
}

export function ImpactPage() {
  return (
    <Page eyebrow="Our impact" title="What’s been pledged — and what actually arrived" lead="Sufra keeps three numbers apart. Only meals the receiving organization confirms with the donor’s handover code count as delivered, and each contribution is counted once.">
      <ImpactView />
    </Page>
  )
}

export function HowItWorksPage() {
  const keys = [
    [Hand, 'Keep clean', 'Wash hands, surfaces and utensils before cooking and packing.'],
    [Sprout, 'Separate raw and cooked', 'Use separate boards and utensils for raw meat; never let raw juices touch cooked food.'],
    [Flame, 'Cook thoroughly', 'Cook meat, chicken and rice dishes all the way through; reheat until steaming hot.'],
    [Thermometer, 'Keep food at safe temperatures', 'Hot above 60°C or chilled below 5°C. Cooked food shouldn’t sit at room temperature for more than 2 hours.'],
    [Droplets, 'Use safe water and ingredients', 'Clean water, fresh in-date ingredients, sealed bottled water for packs.'],
  ] as const
  return (
    <Page wide eyebrow="How it works" title="From a posted need to a confirmed meal">
      <HowSteps />
      <section id="roles" className="mt-20 grid gap-5 md:grid-cols-3">
        {[
          ['For donors', 'Find a verified need, pledge any amount, describe your food and allergens, and follow it to “Received”.', '/explore', 'Explore meals'],
          ['For organizations', 'Post needs in five short steps, review pledges, arrange volunteers and confirm receipt with codes.', '/for-organizations', 'For organizations'],
          ['For volunteers', 'Pick up a collection near you, follow private instructions, and mark pickup and drop-off.', '/app/welcome', 'Volunteer in the app'],
        ].map(([t, d, to, cta]) => (
          <div key={t} className="rounded-[14px] border border-line bg-surface p-6">
            <h2 className="t-h3 text-evergreen">{t}</h2>
            <p className="mt-2 t-small text-ink-2">{d}</p>
            <a href={href(to)} className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-semibold text-green hover:underline">
              {cta} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
            </a>
          </div>
        ))}
      </section>
      <section id="safety" aria-labelledby="safety-h" className="mt-20 scroll-mt-28 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="t-eyebrow">Food safety</p>
          <h2 id="safety-h" className="mt-2 t-h1 text-evergreen">
            Five habits every donor commits to
          </h2>
          <p className="mt-4 t-body text-ink-2">
            Adapted from the <ExternalLink to="https://www.who.int/activities/promoting-safe-food-handling/five-key-to-safer-food">WHO Five Keys to Safer Food</ExternalLink>. Sufra asks for cooking time, storage and allergens, and warns when timing looks unsafe — but Sufra does not inspect or certify food. Donors and receiving organizations stay responsible for safe handling.
          </p>
          <div className="mt-6 aspect-[4/3] overflow-hidden rounded-[14px]">
            <Art kind="kitchen" />
          </div>
        </div>
        <ol className="grid gap-3">
          {keys.map(([Icon, t, d], i) => (
            <li key={t} className="flex gap-4 rounded-[14px] border border-line bg-surface p-5">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-green-soft text-green" aria-hidden>
                <Icon className="size-6" />
              </span>
              <div>
                <h3 className="t-title">
                  {i + 1}. {t}
                </h3>
                <p className="mt-1 t-small text-ink-2">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="faq-h" className="mt-20 max-w-3xl">
        <h2 id="faq-h" className="t-h1 text-evergreen">
          Questions
        </h2>
        <div className="mt-6 divide-y divide-line rounded-[14px] border border-line bg-surface">
          {[
            ['What if I can’t make it after my pledge is accepted?', 'Cancel from your contribution page with a short reason. Your meals go straight back to the request so someone else can cover them. If you’re just late, update your handover time instead.'],
            ['Why can’t I see the exact address?', 'Organizations only share drop-off details with donors they’ve accepted and with assigned volunteers. Sufra never shows where the people receiving meals live.'],
            ['What happens if only part of my food arrives?', 'The organization records how many meals were received. Only those count as delivered; the rest go back to the request.'],
            ['Does Sufra handle money?', 'No. Sufra coordinates food contributions only.'],
            ['What if my internet is slow?', 'Sufra shows clearly when something is still sending, never shows success until it’s saved, and lets you retry safely without creating duplicates.'],
          ].map(([q, a]) => (
            <details key={q} className="group p-5">
              <summary className="flex min-h-11 list-none items-center justify-between gap-4 t-title">
                {q}
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sunken text-lg transition-transform group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <p className="mt-2 t-body text-ink-2">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </Page>
  )
}

export function ForOrganizationsPage() {
  return (
    <Page wide eyebrow="For organizations" title="Run iftar distribution without the WhatsApp chaos" lead="Post exactly what you need, see every pledge in one place, accept what fits and confirm what arrived. Free for masjids, charities and community kitchens.">
      <div className="grid gap-5 md:grid-cols-3">
        {[
          [ClipboardCheck, 'One need, many donors', 'Sufra holds each pledge against your request so you never receive 300 boxes for 150 people.'],
          [Users, 'Volunteers for collection', 'When donors can’t deliver, post a collection task. Volunteers see only what they need, when they need it.'],
          [ShieldCheck, 'Confirmed, not assumed', 'Handover codes, partial receipts and no-show records keep your numbers honest for your committee and donors.'],
        ].map(([Icon, t, d]) => (
          <div key={t as string} className="rounded-[14px] border border-line bg-surface p-6">
            <Icon className="size-8 text-clay" aria-hidden />
            <h2 className="mt-4 t-h3 text-evergreen">{t as string}</h2>
            <p className="mt-2 t-small text-ink-2">{d as string}</p>
          </div>
        ))}
      </div>
      <section id="verification" className="mt-16 scroll-mt-28 grid items-center gap-10 rounded-[14px] bg-evergreen p-6 text-on-dark sm:p-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="t-eyebrow !text-on-dark-2">Verification</p>
          <h2 className="mt-2 t-h1">How organizations are verified</h2>
          <ol className="mt-6 space-y-4">
            {[
              [FileCheck2, 'Register and upload documents', 'Registration certificate, or a letter from a verified masjid committee.'],
              [BadgeCheck, 'Sufra reviews within 48 hours', 'You can prepare requests meanwhile; they stay hidden from donors until you’re verified.'],
              [Lock, 'If declined, you’ll see why', 'Fix the issue and reapply. Declined organizations can’t publish requests.'],
            ].map(([Icon, t, d]) => (
              <li key={t as string} className="flex gap-4">
                <Icon className="mt-0.5 size-6 shrink-0 text-amber" aria-hidden />
                <div>
                  <h3 className="t-title text-on-dark">{t as string}</h3>
                  <p className="t-small text-on-dark-2">{d as string}</p>
                </div>
              </li>
            ))}
          </ol>
          <LinkButton href={href('/app/welcome?role=organization')} variant="give" size="lg" className="mt-8">
            Try the coordinator workspace
          </LinkButton>
          <p className="mt-3 t-caption !text-on-dark-2">The demo uses sample organizations — no sign-up or documents needed.</p>
        </div>
        <div className="aspect-[4/3] overflow-hidden rounded-[14px]">
          <Art kind="kitchen" />
        </div>
      </section>
    </Page>
  )
}

export function LegalPage() {
  return (
    <Page eyebrow="Sufra" title="Privacy & terms" lead="Plain-language commitments for the demo build. A production launch would need a reviewed legal version.">
      <div className="max-w-3xl space-y-12">
        <section id="privacy" className="scroll-mt-28">
          <h2 className="t-h1 text-evergreen">Privacy</h2>
          <ul className="mt-4 list-disc space-y-2 ps-5 t-body text-ink-2">
            <li>Sufra never asks for the names, photos or addresses of people receiving meals.</li>
            <li>Requests show a general area only. Exact drop-off instructions are shared only with accepted donors and assigned volunteers.</li>
            <li>Donor contact details are visible only to the organization receiving that donor’s contribution.</li>
            <li>“Near me” uses your device location once, in your browser, to sort by approximate distance. It isn’t stored or sent anywhere.</li>
            <li>In this demo, all data stays in your browser’s local storage. Use “Reset demo” to clear it.</li>
          </ul>
        </section>
        <section id="terms" className="scroll-mt-28">
          <h2 className="t-h1 text-evergreen">Terms</h2>
          <ul className="mt-4 list-disc space-y-2 ps-5 t-body text-ink-2">
            <li>Sufra coordinates food contributions; it does not prepare, transport, inspect or certify food.</li>
            <li>Donors are responsible for preparing food safely and describing it accurately, including allergens.</li>
            <li>Organizations are responsible for checking food on arrival and for their own distribution.</li>
            <li>Sufra may suspend accounts that misuse the platform or misrepresent their organization.</li>
          </ul>
        </section>
      </div>
    </Page>
  )
}

export function SiteNotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-20">
      <EmptyState art="table" title="We couldn’t find that page" action={<LinkButton href={href('/explore')}>Explore meal needs</LinkButton>}>
        The link may be old, or the demo data was reset in this browser.
      </EmptyState>
    </div>
  )
}
