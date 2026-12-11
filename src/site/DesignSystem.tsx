import { useState } from 'react'
import { HandHeart, Check, Send, Trash2, Plus, Inbox } from '../components/icons.tsx'
import { useStore } from '../lib/store.tsx'
import { progressOf } from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { Art, type ArtKind } from '../art/MealArt.tsx'
import { ContributionCard, IncomingCard, MealCard, OrgCard, RequestRow, TaskCard } from '../components/cards.tsx'
import {
  Button,
  Callout,
  ChoiceGroup,
  ContributionPill,
  EmptyState,
  Field,
  MealMeter,
  Metric,
  PlateTable,
  QuantityStepper,
  RequestPill,
  Sheet,
  SkeletonList,
  inputCls,
  CONTRIBUTION_META,
} from '../components/ui.tsx'
import type { ContributionStatus } from '../lib/types.ts'

const COLORS: [string, string, string, string][] = [
  ['Ink', '#121417', 'Statements, body text, received marks', '16.9:1 on canvas'],
  ['Slate', '#5E6875', 'Chatter, metadata, captions', '5.2:1 on canvas'],
  ['Green', '#146C43', 'Only what is still needed and what you can do next', '5.9:1 on canvas · white on it 6.4:1'],
  ['Canvas', '#F3F5F7', 'Page background', '—'],
  ['Surface', '#FFFFFF', 'Cards and panels', '—'],
  ['Sunken', '#E7EBEF', 'Tracks, chips, quiet tiles', '—'],
  ['Line', '#DDE2E7', 'Hairlines and card edges', '—'],
  ['Ink 2', '#3B424B', 'Secondary reading text', '9.3:1 on canvas'],
  ['Warning', '#8A4B00', 'Food-safety warnings, pending verification', '5.8:1 on its tint'],
  ['Danger', '#A3271B', 'Declined, not received, destructive', '6.1:1 on its tint'],
  ['Info', '#2F4F78', 'Questions, information', '7.0:1 on its tint'],
]

const TYPE: [string, string, string][] = [
  ['t-display', 'Goodness is better when shared.', 'Schibsted Grotesk 640 · 46–109px · −0.045em'],
  ['t-hero', 'Hero — website section', 'Schibsted Grotesk 640 · 34–58px'],
  ['t-h1', 'H1 — page title', 'Schibsted Grotesk 660 · 28–40px'],
  ['t-h2', 'H2 — section heading', 'Schibsted Grotesk 650 · 22–28px'],
  ['t-h3', 'H3 — card title', 'Schibsted Grotesk 640 · 19px'],
  ['t-title', 'Title — list item / UI title', 'Schibsted Grotesk 620 · 17px'],
  ['t-body', 'Body — reading text at 16px', 'Schibsted Grotesk 400 · 16px · 1.55'],
  ['t-small', 'Small — supporting copy', 'Schibsted Grotesk 400 · 14.4px'],
  ['t-label', 'Label — form labels, buttons', 'Schibsted Grotesk 600 · 14px'],
  ['t-chatter', 'Can anyone do 20 more boxes?? fwd', 'Italic 400 · 14.4px · slate — activity, notifications'],
  ['t-meta', 'Meta — dates, areas, timestamps', 'Schibsted Grotesk 400 · 13px · slate'],
  ['t-caption', 'Caption — footnotes, legends', 'Schibsted Grotesk 400 · 12.5px · slate'],
]

export default function DesignSystem() {
  const { state } = useStore()
  const today = todayIso()
  const [sheet, setSheet] = useState(false)
  const [qty, setQty] = useState('25')
  const [chips, setChips] = useState<string[]>(['Halal'])
  const req = state.requests.find((r) => r.id === 'req_labourers') ?? state.requests[0]
  const p = progressOf(state, req, today)
  const con = state.contributions.find((c) => c.status === 'accepted') ?? state.contributions[0]
  const task = state.tasks[0]

  return (
    <div className="mx-auto max-w-[1240px] px-5 py-10 sm:px-8 lg:py-14">
      <p className="t-eyebrow">Design system</p>
      <h1 className="mt-2 t-hero text-evergreen">Chatter into one calm statement</h1>
      <p className="mt-4 max-w-2xl t-lead text-ink-2">
        Iftar offers arrive today as scattered, repeated messages. Sufra turns them into one legible statement of need. Small italic slate text holds the noise; large upright type holds the decision; green marks only what is still needed and what you can do. Type, flat colour, hairlines and whitespace only. Every component on this page is the live one used in the product.
      </p>

      <Section id="direction" title="Direction">
        <div className="grid gap-4 md:grid-cols-[3fr_2fr]">
          <div className="rounded-[14px] border border-line bg-surface p-5">
            <ul className="space-y-1">
              {['150 iftar meals needed tomorrow at G-9 Markaz', 'who is bringing water', 'Can anyone do 20 more boxes?? fwd'].map((l, i) => (
                <li key={i} className="t-chatter" style={{ paddingInlineStart: `${[0, 6, 2][i]}ch` }}>{l}</li>
              ))}
            </ul>
            <p className="mt-6 t-statement">70 still needed.</p>
          </div>
          <div className="rounded-[14px] border border-line bg-surface p-5">
            <h3 className="t-h3">Rules that do not move</h3>
            <ul className="mt-2 space-y-1.5 t-small text-ink-2">
              <li>Disorder above, order below.</li>
              <li>Chatter is always small, italic and slate.</li>
              <li>Green only for the remaining need and the next action.</li>
              <li>No illustration, icon family or SVG — type carries meaning.</li>
              <li>Urdu is set in Gulzar Nastaliq and is never italic.</li>
            </ul>
          </div>
        </div>
      </Section>

      <Section id="color" title="Colour">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {COLORS.map(([n, hex, use, ratio]) => (
            <li key={n} className="overflow-hidden rounded-[12px] border border-line bg-surface">
              <span className="block h-16" style={{ background: hex }} />
              <div className="p-3">
                <p className="t-label">
                  {n} <span className="font-mono text-xs text-ink-3">{hex}</span>
                </p>
                <p className="t-caption">{use}</p>
                <p className="t-caption !text-ink-2">{ratio}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 t-small text-ink-2">Status is never colour alone: every pill carries a word. Directional and confirming marks (→ ✓ × + −) are typed glyphs, not icons.</p>
      </Section>

      <Section id="type" title="Typography">
        <div className="divide-y divide-line rounded-[14px] border border-line bg-surface">
          {TYPE.map(([cls, sample, spec]) => (
            <div key={cls} className="grid gap-1 p-4 md:grid-cols-[1fr_260px] md:items-baseline">
              <p className={`${cls} ${cls.startsWith('t-h') || cls === 't-display' || cls === 't-hero' ? 'text-evergreen' : ''}`}>{sample}</p>
              <p className="font-mono text-xs text-ink-3">
                .{cls} · {spec}
              </p>
            </div>
          ))}
          <div className="grid gap-1 p-4 md:grid-cols-[1fr_260px] md:items-baseline">
            <p className="t-metric text-5xl text-evergreen">1,240</p>
            <p className="font-mono text-xs text-ink-3">.t-metric · Schibsted Grotesk 700 · tabular lining numerals</p>
          </div>
          <div className="grid gap-1 p-4 md:grid-cols-[1fr_260px] md:items-baseline" lang="ur" dir="rtl">
            <p className="font-urdu text-3xl leading-[2.1] text-evergreen">نیکی بانٹنے سے بڑھتی ہے</p>
            <p className="font-mono text-xs text-ink-3" dir="ltr">
              Urdu · Gulzar (Nastaliq) · line-height 2.1 · RTL
            </p>
          </div>
        </div>
      </Section>

      <Section id="tokens" title="Spacing, radius, elevation">
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-[14px] border border-line bg-surface p-5">
            <p className="t-label">Spacing (4px base)</p>
            <div className="mt-3 space-y-2">
              {[4, 8, 12, 16, 24, 32, 48, 64].map((s) => (
                <div key={s} className="flex items-center gap-3 t-caption">
                  <span className="w-8 text-end">{s}</span>
                  <span className="h-3 rounded bg-green-600" style={{ width: s * 2 }} />
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-[14px] border border-line bg-surface p-5">
            <p className="t-label">Radius</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {[8, 12, 16, 22, 28, 999].map((r) => (
                <div key={r} className="grid size-16 place-items-center border-2 border-green bg-green-soft t-caption" style={{ borderRadius: r }}>
                  {r === 999 ? 'pill' : r}
                </div>
              ))}
            </div>
            <p className="mt-3 t-caption">Inputs 12 · list items 16 · cards 22 · panels 24–28 · buttons and chips pill.</p>
          </div>
          <div className="rounded-[14px] border border-line bg-surface p-5">
            <p className="t-label">Elevation</p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {['--shadow-1', '--shadow-2', '--shadow-3'].map((s, i) => (
                <div key={s} className="grid h-16 place-items-center rounded-2xl bg-surface t-caption" style={{ boxShadow: `var(${s})` }}>
                  {['Card', 'Hover', 'Sheet'][i]}
                </div>
              ))}
            </div>
            <p className="mt-3 t-caption">Icons: Lucide, 1.9px stroke · 16 inline, 20 buttons, 24 section, 22 tab bar.</p>
          </div>
        </div>
      </Section>

      <Section id="buttons" title="Buttons & controls">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="give">
            <HandHeart className="size-4.5" aria-hidden /> Give (amber)
          </Button>
          <Button>
            <Check className="size-4.5" aria-hidden /> Primary
          </Button>
          <Button variant="secondary">
            <Plus className="size-4.5" aria-hidden /> Secondary
          </Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">
            <Trash2 className="size-4.5" aria-hidden /> Danger
          </Button>
          <Button loading loadingText="Sending…">
            <Send className="size-4.5" aria-hidden /> Loading
          </Button>
          <Button disabled>Disabled</Button>
          <Button variant="secondary" onClick={() => setSheet(true)}>
            Open bottom sheet
          </Button>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <Field label="Text field" hint="Hint sits above the input so it isn’t hidden by the keyboard.">
            {(a) => <input {...a} className={inputCls} placeholder="e.g. Chicken biryani boxes" />}
          </Field>
          <Field label="With error" error="Describe the food clearly.">
            {(a) => <input {...a} className={inputCls} defaultValue="food" />}
          </Field>
          <Field label="Quantity stepper">{(a) => <QuantityStepper id={a.id} value={qty} onChange={setQty} max={70} />}</Field>
        </div>
        <div className="mt-6">
          <ChoiceGroup name="ds-chips" legend="Choice chips (real checkboxes)" multiple options={['Halal', 'Vegetarian', 'Nut-free'].map((v) => ({ value: v, label: v }))} value={chips} onChange={(v) => setChips(v as string[])} />
        </div>
      </Section>

      <Section id="status" title="Status & progress">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(CONTRIBUTION_META) as ContributionStatus[]).map((s) => (
            <ContributionPill key={s} status={s} />
          ))}
          <RequestPill p={{ status: 'open', urgent: true }} />
          <RequestPill p={{ status: 'held', urgent: false }} />
          <RequestPill p={{ status: 'fulfilled', urgent: false }} />
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-[14px] border border-line bg-surface p-5">
            <p className="mb-3 t-label">Meal meter (with text legend + aria description)</p>
            <MealMeter p={p} />
          </div>
          <div className="rounded-[14px] border border-line bg-surface p-5">
            <p className="mb-3 t-label">Plate table — signature visual</p>
            <PlateTable p={p} />
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Metric label="Pledged" value={350} tone="pledged" hint="Metric card" />
          <Metric label="Accepted" value={290} tone="accepted" />
          <Metric label="Delivered" value={80} tone="delivered" />
          <Metric label="Default" value={12} />
        </div>
      </Section>

      <Section id="cards" title="Cards — different jobs, different shapes">
        <div className="grid gap-5 lg:grid-cols-3 [&>*]:min-w-0">
          <div>
            <p className="mb-2 t-caption">Meal card · discovery</p>
            <MealCard req={req} to={`/r/${req.id}`} />
          </div>
          <div className="space-y-5">
            <div>
              <p className="mb-2 t-caption">Contribution card · donor status</p>
              <ContributionCard c={con} />
            </div>
            <div>
              <p className="mb-2 t-caption">Incoming card · organization queue</p>
              <IncomingCard c={con} />
            </div>
            <div>
              <p className="mb-2 t-caption">Request row · coordinator</p>
              <RequestRow req={req} to={`/r/${req.id}`} />
            </div>
          </div>
          <div className="space-y-5">
            <div>
              <p className="mb-2 t-caption">Organization card</p>
              <OrgCard org={state.organizations[0]} />
            </div>
            {task && (
              <div>
                <p className="mb-2 t-caption">Task card · volunteer</p>
                <TaskCard t={task} to="/app/tasks" />
              </div>
            )}
          </div>
        </div>
      </Section>

      <Section id="feedback" title="Feedback & states">
        <div className="grid gap-4 lg:grid-cols-2">
          <Callout tone="success" title="Received — counted as delivered impact">Confirmation states use success green + icon.</Callout>
          <Callout tone="warning" title="Food-safety reminder">Cooking more than 4 hours before handover — keep it hot or chilled.</Callout>
          <Callout tone="danger" title="Not sent">You’re offline. Nothing was sent — reconnect and try again.</Callout>
          <Callout tone="info" title="Question from the organization">Is the daal made without meat stock?</Callout>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <EmptyState art="table" title="Every table is covered right now">
            Empty states explain what happened and offer the next step.
          </EmptyState>
          <div>
            <p className="mb-2 t-caption">Skeleton loader</p>
            <SkeletonList rows={2} />
          </div>
        </div>
      </Section>

      <Section id="illustration" title="Illustration set">
        <p className="mb-4 max-w-2xl t-small text-ink-2">
          Original artwork for every image slot: warm top-left light, flat forms with one shadow plane, food as the focal point, 4:3 crops on cards and 21:8 on request headers. No people’s faces — Sufra never shows the people receiving meals. Licensed food photography can replace any slot via <code className="font-mono text-xs">src/art/photos.ts</code>.
        </p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {(['box', 'dates', 'deg', 'fruit', 'kitchen', 'volunteer', 'handover', 'table'] as ArtKind[]).map((k) => (
            <figure key={k} className="overflow-hidden rounded-[14px] border border-line bg-surface">
              <div className="aspect-[4/3]">
                <Art kind={k} />
              </div>
              <figcaption className="p-3 t-caption">{k}</figcaption>
            </figure>
          ))}
        </div>
      </Section>

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Bottom sheet" footer={<Button className="w-full" onClick={() => setSheet(false)}>Done</Button>}>
        <p className="t-small text-ink-2">On phones this slides up from the bottom; on larger screens it’s a centred dialog. Focus is trapped, Escape closes, and focus returns to the trigger.</p>
        <div className="mt-4">
          <EmptyState compact icon={<Inbox />} title="Example content" />
        </div>
      </Sheet>
    </div>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="mt-16 scroll-mt-28">
      <h2 id={`${id}-h`} className="mb-5 t-h1 text-evergreen">
        {title}
      </h2>
      {children}
    </section>
  )
}
