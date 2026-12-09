import { ArrowRight, ClipboardList, Users, ShieldCheck, Building2, HandHeart } from 'lucide-react'
import { useStore } from '../lib/store.tsx'
import { impactOf, isOpenForPledges, progressOf } from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { href } from '../lib/router.tsx'
import { fmtNum } from '../lib/format.ts'
import { SufraTable } from '../components/SufraTable.tsx'
import { RequestCard } from '../components/RequestCard.tsx'
import { Badge, Card, LinkButton } from '../components/ui.tsx'

export default function Landing() {
  const { state } = useStore()
  const today = todayIso()
  const open = state.requests.filter((r) => isOpenForPledges(state, r, today))
  const impact = impactOf(state)
  const needed = open.reduce((n, r) => n + progressOf(state, r).remaining, 0)
  const feature = open[0]
  const fp = feature ? progressOf(state, feature) : null
  const filled = fp ? Math.round(((fp.needed - fp.remaining) / fp.needed) * 14) : 6

  return (
    <div className="-mt-6">
      {/* Hero */}
      <section className="relative -mx-4 overflow-hidden px-4 pt-10 pb-12 sm:pt-14">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div className="animate-rise">
            <Badge tone="amber" className="mb-4">For Ramadan iftar distribution</Badge>
            <h1 className="text-[2.6rem] leading-[1.05] font-semibold sm:text-6xl">
              Fill every plate <span className="text-green-600 italic">at the table.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-ink/80">
              Sufra lets masjids, charities and community kitchens post the iftar meals they need. Donors pledge part of a need, and the
              organization confirms what actually arrived.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <LinkButton href={href('/explore')} variant="primary" className="min-h-12 px-5 text-base">
                See meals needed <ArrowRight className="size-4.5" aria-hidden />
              </LinkButton>
              <LinkButton href={href('/demo')} variant="outline" className="min-h-12 px-5 text-base">
                I coordinate an organization
              </LinkButton>
            </div>
            <p className="mt-5 text-sm text-muted">
              <strong className="text-ink">{fmtNum(needed)}</strong> meals still needed across{' '}
              <strong className="text-ink">{open.length}</strong> open requests · <span className="italic">sample data</span>
            </p>
          </div>
          <div className="relative">
            <div className="absolute inset-6 -z-10 rounded-[40px] bg-green-tint blur-2xl" aria-hidden />
            <SufraTable
              filled={filled}
              className="w-full drop-shadow-sm"
              title={fp ? `Illustration: ${fp.needed - fp.remaining} of ${fp.needed} meals committed for “${feature!.title}”` : undefined}
            />
            {feature && fp && (
              <p className="mt-2 text-center text-sm text-muted">
                Filled plates show meals committed to <span className="font-semibold text-ink">“{feature.title}”</span>.
                Each empty plate is a meal still needed.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Three ideas */}
      <section aria-labelledby="how" className="py-8">
        <h2 id="how" className="text-3xl font-semibold">How Sufra works</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            { icon: ClipboardList, t: 'Give to a real need', d: 'Organizations post exactly what they need: “150 iftar boxes, tomorrow, 4:30–5:45 PM.” No guessing what to cook.' },
            { icon: Users, t: 'Fill it together', d: 'Give 20 meals or 200. Sufra keeps count so donors together cover the need without sending too much.' },
            { icon: ShieldCheck, t: 'Count only what arrived', d: 'Pledged, accepted and delivered are shown separately. A meal counts as delivered only after the organization confirms it with a handover code.' },
          ].map((f, i) => (
            <Card key={f.t} className="p-6">
              <div className="mb-4 flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-green text-cream" aria-hidden>
                  <f.icon className="size-5" />
                </span>
                <span className="font-display text-sm font-semibold text-amber-ink">0{i + 1}</span>
              </div>
              <h3 className="text-xl font-semibold">{f.t}</h3>
              <p className="mt-2 text-ink/80">{f.d}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Journey strip */}
      <section aria-labelledby="journey" className="my-8 overflow-hidden rounded-3xl bg-evergreen p-6 text-cream sm:p-10">
        <h2 id="journey" className="text-3xl font-semibold text-cream">From pledge to plate</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Organization posts a need', '“200 meals for Friday”'],
            ['Donor pledges part of it', '“I can give 50 boxes”'],
            ['Organization accepts', 'Handover details + code shared'],
            ['Food arrives, code confirmed', 'Counted as delivered impact'],
          ].map(([t, d], i) => (
            <li key={t} className="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
              <span className="grid size-8 place-items-center rounded-full bg-amber font-display font-semibold text-ink">{i + 1}</span>
              <p className="mt-3 font-semibold">{t}</p>
              <p className="mt-1 text-sm text-cream/80">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Live needs */}
      {open.length > 0 && (
        <section aria-labelledby="needs" className="py-6">
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 id="needs" className="text-3xl font-semibold">Needs open now</h2>
            <a href={href('/explore')} className="inline-flex min-h-11 items-center gap-1 font-semibold text-green hover:underline">
              All requests <ArrowRight className="size-4" aria-hidden />
            </a>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {open.slice(0, 3).map((r) => (
              <RequestCard key={r.id} req={r} compact />
            ))}
          </div>
        </section>
      )}

      {/* Impact teaser */}
      <section aria-labelledby="impact-h" className="my-8 grid gap-6 rounded-3xl border border-line bg-paper p-6 sm:p-10 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h2 id="impact-h" className="text-3xl font-semibold">Impact you can check</h2>
          <p className="mt-3 text-ink/80">
            We report three separate numbers. Only meals the receiving organization has confirmed count as delivered.
          </p>
          <a href={href('/impact')} className="mt-4 inline-flex min-h-11 items-center gap-1 font-semibold text-green hover:underline">
            See the impact page <ArrowRight className="size-4" aria-hidden />
          </a>
        </div>
        <dl className="grid grid-cols-3 gap-3 text-center">
          {[
            ['Pledged', impact.mealsPledged, 'bg-amber-tint'],
            ['Accepted', impact.mealsAccepted, 'bg-green-tint'],
            ['Delivered', impact.mealsDelivered, 'bg-evergreen text-cream'],
          ].map(([l, v, c]) => (
            <div key={l as string} className={`rounded-2xl p-4 ${c}`}>
              <dt className="text-sm font-semibold opacity-90">{l}</dt>
              <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">{fmtNum(v as number)}</dd>
            </div>
          ))}
          <p className="col-span-3 text-xs text-muted">Sample data in this demo, not real-world results.</p>
        </dl>
      </section>

      {/* Roles */}
      <section aria-labelledby="who" className="grid gap-4 py-6 md:grid-cols-2">
        <h2 id="who" className="sr-only">Who Sufra is for</h2>
        <Card className="p-6">
          <Building2 className="size-7 text-green" aria-hidden />
          <h3 className="mt-3 text-xl font-semibold">For masjids, charities and kitchens</h3>
          <p className="mt-2 text-ink/80">Post one need and accept or decline each pledge as it arrives. Confirm receipt with the donor’s handover code. No more keeping track of offers across WhatsApp groups.</p>
        </Card>
        <Card className="p-6">
          <HandHeart className="size-7 text-green" aria-hidden />
          <h3 className="mt-3 text-xl font-semibold">For home cooks, restaurants and businesses</h3>
          <p className="mt-2 text-ink/80">Find a verified organization near you and give the quantity you can manage. You’ll see when your food is accepted and when it’s received.</p>
        </Card>
      </section>
    </div>
  )
}
