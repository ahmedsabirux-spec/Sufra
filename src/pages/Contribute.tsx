import { useRef, useState } from 'react'
import { ArrowLeft, ShieldCheck, AlertTriangle, Pencil, Send, ExternalLink } from 'lucide-react'
import { useStore } from '../lib/store.tsx'
import {
  createContribution,
  exceedsTwoHours,
  isOpenForPledges,
  progressOf,
  validateContribution,
  type ContributionDraft,
  type Errors,
} from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { fmtDate, fmtNum, fmtTime } from '../lib/format.ts'
import { href, navigate } from '../lib/router.tsx'
import type { Handover } from '../lib/types.ts'
import { Button, Callout, Card, Field, LinkButton, MealMeter, PageHeader, VerifiedBadge, cx, inputCls } from '../components/ui.tsx'
import NotFound from './NotFound.tsx'

export const SAFETY_POINTS = [
  'Cook and pack in a clean kitchen, with washed hands and clean surfaces and utensils.',
  'Keep raw meat away from cooked food, and use separate utensils for each.',
  'Cook meat, chicken and rice dishes all the way through.',
  'Keep cooked food hot (above 60°C) or chilled (below 5°C). Don’t leave it at room temperature for more than 2 hours.',
  'Use safe water and fresh, in-date ingredients.',
  'List any common allergens (nuts, dairy, egg, wheat) in the food description.',
]

export default function Contribute({ id }: { id: string }) {
  const { state, session, setSession, update, toast } = useStore()
  const req = state.requests.find((r) => r.id === id)
  const today = todayIso()
  const [step, setStep] = useState<'form' | 'review'>('form')
  const [errors, setErrors] = useState<Errors<ContributionDraft>>({})
  const formRef = useRef<HTMLFormElement>(null)
  const [d, setD] = useState<ContributionDraft>(() => ({
    quantity: '',
    foodDescription: '',
    preparation: '',
    handover: req && req.handover !== 'Either' ? req.handover : '',
    cookedAt: '',
    arrivalTime: req?.windowStart ?? '',
    donorPhoneNote: '',
    safetyAcknowledged: false,
  }))

  if (!req) return <NotFound what="request" />
  const org = state.organizations.find((o) => o.id === req.orgId)!
  const p = progressOf(state, req)
  const unit = req.mealType === 'Dates & water' ? 'packs' : 'meals'
  const back = (
    <a href={href(`/r/${req.id}`)} className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-green hover:underline">
      <ArrowLeft className="size-4" aria-hidden /> Back to request
    </a>
  )

  if (session?.role !== 'donor') {
    return (
      <div className="mx-auto max-w-xl">
        {back}
        <PageHeader eyebrow="Contribute" title="Who is giving?">
          {session?.role === 'organization'
            ? 'You’re signed in as an organization. To try giving, switch to a donor account.'
            : 'Choose a demo donor account to continue. No sign-up needed.'}
        </PageHeader>
        <ul className="grid gap-2.5">
          {state.donors.map((dn) => (
            <li key={dn.id}>
              <Button
                variant="outline"
                className="w-full justify-between"
                onClick={() => {
                  setSession({ role: 'donor', actorId: dn.id })
                  toast(`Signed in as ${dn.name} (demo).`, 'info')
                }}
              >
                <span>{dn.name}</span>
                <span className="text-sm font-normal text-muted">{dn.kind}</span>
              </Button>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  if (!isOpenForPledges(state, req, today)) {
    return (
      <div className="mx-auto max-w-xl">
        {back}
        <Callout tone="amber" title="This request isn’t taking new pledges">
          It’s fully pledged, closed or past its date. Take a look at other open needs.
        </Callout>
        <LinkButton href={href('/explore')} className="mt-4">
          Explore open needs
        </LinkButton>
      </div>
    )
  }

  const set = <K extends keyof ContributionDraft>(k: K, v: ContributionDraft[K]) => {
    setD((x) => ({ ...x, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }
  const qty = Number(d.quantity)
  const qtyValid = Number.isInteger(qty) && qty > 0 && qty <= p.remaining
  const preview = qtyValid ? { ...p, awaitingReview: p.awaitingReview + qty, remaining: p.remaining - qty } : p
  const longWait = exceedsTwoHours(d.cookedAt, d.arrivalTime)

  const toReview = (e: React.FormEvent) => {
    e.preventDefault()
    const errs = validateContribution(state, req, d, today)
    setErrors(errs)
    if (Object.keys(errs).length) {
      requestAnimationFrame(() => (formRef.current?.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus())
      return
    }
    setStep('review')
    window.scrollTo({ top: 0 })
  }

  const submit = () => {
    try {
      // Compute outside the state updater so validation errors surface here, not during render.
      const r = createContribution(state, req, session.actorId, d, today)
      update(() => r.state)
      navigate(`/c/${r.id}/new`)
    } catch (err) {
      toast((err as Error).message, 'error')
      setStep('form')
    }
  }

  if (step === 'review') {
    return (
      <div className="mx-auto max-w-2xl">
        <button onClick={() => setStep('form')} className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-green hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> Edit details
        </button>
        <PageHeader eyebrow="Step 2 of 2 · Review" title="Check your contribution">
          Nothing is sent until you confirm. {org.name} will then review it.
        </PageHeader>
        <Card className="overflow-hidden">
          <div className="bg-evergreen p-5 text-cream">
            <p className="text-sm text-cream/80">You’re pledging</p>
            <p className="font-display text-5xl font-semibold tabular-nums">
              {fmtNum(qty)} <span className="text-2xl">{unit}</span>
            </p>
            <p className="mt-1 text-cream/90">
              to {org.name} · “{req.title}”
            </p>
          </div>
          <dl className="divide-y divide-line">
            {[
              ['Food', d.foodDescription],
              ['Preparation & storage', d.preparation],
              ['Cooked at', fmtTime(d.cookedAt)],
              ['Handover', `${d.handover} · ${fmtDate(req.date, today)} at ${fmtTime(d.arrivalTime)}`],
              ['Note for organization', d.donorPhoneNote || '—'],
              ['Food-handling commitments', 'Confirmed'],
            ].map(([k, v]) => (
              <div key={k} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[200px_1fr]">
                <dt className="text-sm text-muted">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="border-t border-line p-5">
            <p className="mb-2 text-sm font-semibold">After your pledge</p>
            <MealMeter p={preview} />
            <p className="mt-3 text-sm text-muted">
              {preview.remaining > 0
                ? `${fmtNum(preview.remaining)} ${unit} will still be needed from other donors.`
                : 'Your pledge covers the rest of this need. JazakAllah khair!'}
            </p>
          </div>
        </Card>
        {longWait && (
          <div className="mt-4">
            <Callout tone="amber" title="More than 2 hours between cooking and handover">
              Keep the food hot (above 60°C) or chilled (below 5°C) until handover.
            </Callout>
          </div>
        )}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setStep('form')}>
            <Pencil className="size-4" aria-hidden /> Edit
          </Button>
          <Button variant="amber" onClick={submit} className="min-h-12 px-6 text-base">
            <Send className="size-4.5" aria-hidden /> Confirm pledge
          </Button>
        </div>
      </div>
    )
  }

  const quick = [10, 25, 50, 100].filter((n) => n < p.remaining)

  return (
    <div className="mx-auto max-w-2xl">
      {back}
      <PageHeader eyebrow="Step 1 of 2 · Details" title="Contribute meals">
        to <span className="font-semibold text-ink">{org.name}</span> for “{req.title}”
      </PageHeader>

      <Card className="mb-6 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <VerifiedBadge org={org} />
          <p className="text-sm text-muted">
            {fmtDate(req.date, today)} · {fmtTime(req.windowStart)}–{fmtTime(req.windowEnd)} · {req.area}
          </p>
        </div>
        <p className="mt-3 text-sm">
          <span className="font-semibold">{fmtNum(p.remaining)}</span> of {fmtNum(p.needed)} {unit} still needed ·{' '}
          <span className="text-muted">{req.mealType}{req.requirements.length ? ' · ' + req.requirements.join(', ') : ''}</span>
        </p>
        {req.notes && <p className="mt-2 text-sm text-muted">{req.notes}</p>}
      </Card>

      <form ref={formRef} onSubmit={toReview} noValidate className="space-y-6">
        <fieldset className="space-y-5">
          <legend className="mb-1 font-display text-xl font-semibold text-evergreen">Your meals</legend>
          <Field label={`How many ${unit} can you give?`} hint={`Any amount from 1 to ${fmtNum(p.remaining)}. Other donors can cover the rest.`} error={errors.quantity}>
            {(a) => (
              <div>
                <input {...a} type="number" inputMode="numeric" min={1} max={p.remaining} step={1} value={d.quantity} onChange={(e) => set('quantity', e.target.value)} className={cx(inputCls, 'max-w-48 text-lg font-semibold')} />
                <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Quick amounts">
                  {[...quick, p.remaining].map((n, i) => (
                    <button
                      type="button"
                      key={n + '-' + i}
                      onClick={() => set('quantity', String(n))}
                      aria-pressed={d.quantity === String(n)}
                      className={cx(
                        'min-h-10 rounded-full border px-3.5 text-sm font-semibold transition-colors',
                        d.quantity === String(n) ? 'border-green bg-green text-white' : 'border-line bg-paper hover:border-green/50',
                      )}
                    >
                      {n === p.remaining ? `All ${fmtNum(n)}` : n}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Field>
          {qtyValid && (
            <div className="animate-rise rounded-xl bg-paper p-4 ring-1 ring-line">
              <MealMeter p={preview} size="sm" />
            </div>
          )}
          <Field label="What food are you giving?" hint="e.g. “Chicken biryani boxes with 3 dates and water”. List any allergens." error={errors.foodDescription}>
            {(a) => <input {...a} value={d.foodDescription} onChange={(e) => set('foodDescription', e.target.value)} className={inputCls} />}
          </Field>
          <Field label="Preparation & storage" hint="Where it’s cooked, and how it’s kept until handover (hot, chilled, sealed)." error={errors.preparation}>
            {(a) => <textarea {...a} rows={3} value={d.preparation} onChange={(e) => set('preparation', e.target.value)} className={inputCls} />}
          </Field>
        </fieldset>

        <fieldset className="space-y-5">
          <legend className="mb-1 font-display text-xl font-semibold text-evergreen">Handover</legend>
          <Field label="How will the food reach them?" error={errors.handover} hint={req.handover === 'Either' ? 'This organization accepts either.' : `This organization asked for: ${req.handover}.`}>
            {(a) => (
              <select {...a} value={d.handover} onChange={(e) => set('handover', e.target.value as Handover)} className={inputCls}>
                <option value="">Choose…</option>
                {(req.handover === 'Either' ? ['Donor drops off', 'Organization collects'] : [req.handover]).map((h) => (
                  <option key={h}>{h}</option>
                ))}
              </select>
            )}
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Handover time" hint={`Between ${fmtTime(req.windowStart)} and ${fmtTime(req.windowEnd)}`} error={errors.arrivalTime}>
              {(a) => <input {...a} type="time" min={req.windowStart} max={req.windowEnd} value={d.arrivalTime} onChange={(e) => set('arrivalTime', e.target.value)} className={inputCls} />}
            </Field>
            <Field label="Cooked or packed at" hint="Roughly is fine." error={errors.cookedAt}>
              {(a) => <input {...a} type="time" value={d.cookedAt} onChange={(e) => set('cookedAt', e.target.value)} className={inputCls} />}
            </Field>
          </div>
          {longWait && (
            <Callout tone="amber" title="That’s more than 2 hours before handover">
              Cooked food shouldn’t sit at room temperature for more than 2 hours. Keep it hot or chilled, or cook closer to the
              handover time.
            </Callout>
          )}
          <Field label="Note for the organization" optional hint="e.g. vehicle, who will drop off, best way to reach you.">
            {(a) => <input {...a} value={d.donorPhoneNote} onChange={(e) => set('donorPhoneNote', e.target.value)} className={inputCls} />}
          </Field>
        </fieldset>

        <fieldset>
          <legend className="mb-3 flex items-center gap-2 font-display text-xl font-semibold text-evergreen">
            <ShieldCheck className="size-5" aria-hidden /> Food-handling commitments
          </legend>
          <div className={cx('rounded-2xl border bg-paper p-5', errors.safetyAcknowledged ? 'border-danger' : 'border-line')}>
            <ul className="grid list-disc gap-2 pl-5 text-sm text-ink/90 marker:text-green">
              {SAFETY_POINTS.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">
              Adapted from the{' '}
              <a className="inline-flex items-center gap-0.5 font-semibold text-green underline" href="https://www.who.int/activities/promoting-safe-food-handling/five-key-to-safer-food" target="_blank" rel="noreferrer">
                WHO Five Keys to Safer Food <ExternalLink className="size-3" aria-hidden />
              </a>
              . Sufra doesn’t inspect or certify food. You and the receiving organization stay responsible for safe handling.
            </p>
            <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 rounded-xl bg-green-tint p-3.5 font-semibold">
              <input
                type="checkbox"
                checked={d.safetyAcknowledged}
                onChange={(e) => set('safetyAcknowledged', e.target.checked)}
                aria-invalid={!!errors.safetyAcknowledged || undefined}
                aria-describedby={errors.safetyAcknowledged ? 'safety-err' : undefined}
                className="mt-0.5 size-5 shrink-0 accent-[#1F5D4E]"
              />
              I’ll follow these food-handling practices for this contribution.
            </label>
            {errors.safetyAcknowledged && (
              <p id="safety-err" className="mt-2 flex items-center gap-1.5 text-sm font-medium text-danger">
                <AlertTriangle className="size-4" aria-hidden /> {errors.safetyAcknowledged}
              </p>
            )}
          </div>
        </fieldset>

        {Object.values(errors).some(Boolean) && (
          <Callout tone="danger" title="A few details need attention">
            Fix the highlighted fields above, then continue.
          </Callout>
        )}
        <div className="flex justify-end">
          <Button type="submit" variant="primary" className="min-h-12 w-full px-6 text-base sm:w-auto">
            Review contribution
          </Button>
        </div>
      </form>
    </div>
  )
}
