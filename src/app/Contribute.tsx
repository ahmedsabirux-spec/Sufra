import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Pencil, Send, ShieldCheck, AlertTriangle, History } from 'lucide-react'
import { useMutation, useStore, useSession } from '../lib/store.tsx'
import {
  ALLERGENS,
  CONTRIBUTION_STEPS,
  NONE_DECLARED,
  STORAGE,
  createContribution,
  progressOf,
  safetyWarnings,
  validateContribution,
  type ContributionDraft,
  type Errors,
} from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { fmtDate, fmtNum, fmtTime, fmtWindow, unitFor } from '../lib/format.ts'
import { href, navigate } from '../lib/router.tsx'
import type { Handover, Storage } from '../lib/types.ts'
import { Art, ART_FOR_MEAL } from '../art/MealArt.tsx'
import { Button, Callout, ChoiceGroup, ErrorSummary, Field, LinkButton, MealMeter, PlateTable, QuantityStepper, VerifiedMark, cx, inputCls } from '../components/ui.tsx'
import { ExternalLink } from '../components/cards.tsx'
import { AppPage, StickyActions } from './AppShell.tsx'

export const SAFETY_POINTS = [
  'I’ll cook and pack in a clean kitchen, with washed hands and clean surfaces and utensils.',
  'I’ll keep raw meat away from cooked food and use separate utensils.',
  'I’ll cook meat, chicken and rice dishes all the way through.',
  'I’ll keep cooked food hot (above 60°C) or chilled (below 5°C), and not at room temperature for more than 2 hours.',
  'I’ll use safe water and fresh, in-date ingredients.',
  'I’ve listed any common allergens and will tell the organization about anything unusual.',
]

const STEP_NAMES = [...CONTRIBUTION_STEPS.map((s) => s.title), 'Review']

export default function Contribute({ id }: { id: string }) {
  const { state } = useStore()
  const { session } = useSession()
  const today = todayIso()
  const req = state.requests.find((r) => r.id === id)
  const draftKey = `sufra-draft-${id}-${session?.actorId}`
  const blank: ContributionDraft = {
    quantity: '',
    foodDescription: '',
    allergens: [],
    storage: '',
    preparation: '',
    meetsRequirements: '',
    requirementNote: '',
    handover: req && req.handover !== 'Either' ? req.handover : '',
    cookedAt: '',
    arrivalTime: req?.windowStart ?? '',
    donorNote: '',
    safetyAcknowledged: false,
  }
  const saved = useMemo(() => {
    try {
      const s = localStorage.getItem(draftKey)
      return s ? (JSON.parse(s) as ContributionDraft) : null
    } catch {
      return null
    }
  }, [draftKey])
  const [d, setD] = useState<ContributionDraft>(blank)
  const [offerRestore, setOfferRestore] = useState(!!saved)
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState<Errors<ContributionDraft>>({})
  const [showSummary, setShowSummary] = useState(false)
  const m = useMutation()

  // Abandoned forms aren't lost: keep a local draft until submitted.
  useEffect(() => {
    if (offerRestore) return
    const dirty = d.quantity || d.foodDescription || d.preparation
    try {
      if (dirty) localStorage.setItem(draftKey, JSON.stringify(d))
    } catch {
      /* ignore */
    }
  }, [d, draftKey, offerRestore])

  if (!req) return null
  const org = state.organizations.find((o) => o.id === req.orgId)!
  const p = progressOf(state, req, today)
  const unit = unitFor(req.mealType)

  if (p.status !== 'open') {
    return (
      <AppPage title="Contribute meals" back={`/app/r/${req.id}`}>
        <Callout tone="info" title="This request isn’t taking new pledges" action={<LinkButton href={href('/app/explore')}>Find another need</LinkButton>}>
          It’s fully pledged, closed or past its date. If a pledge is declined or cancelled, meals can reopen here.
        </Callout>
      </AppPage>
    )
  }

  const set = <K extends keyof ContributionDraft>(k: K, v: ContributionDraft[K]) => {
    setD((x) => ({ ...x, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }
  const q = Number(d.quantity)
  const qOk = Number.isInteger(q) && q > 0 && q <= p.remaining
  const preview = qOk ? { ...p, awaitingReview: p.awaitingReview + q, remaining: p.remaining - q, committed: p.committed + q } : p
  const warnings = safetyWarnings(d, req.mealType)
  const isReview = step === CONTRIBUTION_STEPS.length

  const goNext = () => {
    const all = validateContribution(state, req, d, today)
    const fields = CONTRIBUTION_STEPS[step].fields
    const stepErrs: Errors<ContributionDraft> = {}
    for (const f of fields) if (all[f]) stepErrs[f] = all[f]
    setErrors(stepErrs)
    if (Object.keys(stepErrs).length) {
      setShowSummary(true)
      return
    }
    setShowSummary(false)
    setStep(step + 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const submit = async () => {
    await m.run(
      (s) => {
        const r = createContribution(s, req.id, session!.actorId, d, today)
        return { state: r.state, result: r.id }
      },
      {
        success: 'Pledge sent. The organization has been notified.',
        onSuccess: (newId) => {
          try {
            localStorage.removeItem(draftKey)
          } catch {
            /* ignore */
          }
          navigate(`/app/c/${newId}?new=1`, { replace: true })
        },
        onDomainError: (e) => {
          if (e.code === 'conflict') {
            setStep(0)
            setErrors({ quantity: `${e.message} Another donor pledged while you were filling this in.` })
            setShowSummary(false)
          }
        },
      },
    )
  }

  return (
    <AppPage title="Contribute meals" back={`/app/r/${req.id}`} subtitle={<>to <b className="text-ink">{org.name}</b> · {req.title}</>}>
      {offerRestore && saved && (
        <div className="mb-5">
          <Callout
            tone="info"
            icon={<History className="size-5" aria-hidden />}
            title="You have an unfinished contribution for this request"
            action={
              <>
                <Button size="sm" onClick={() => { setD({ ...blank, ...saved, safetyAcknowledged: false }); setOfferRestore(false) }}>
                  Continue where I left off
                </Button>
                <Button size="sm" variant="quiet" onClick={() => { try { localStorage.removeItem(draftKey) } catch { /* ignore */ } setOfferRestore(false) }}>
                  Start fresh
                </Button>
              </>
            }
          />
        </div>
      )}

      {/* Progress through steps */}
      <ol className="mb-6 grid grid-cols-5 gap-1.5" aria-label={`Step ${step + 1} of ${STEP_NAMES.length}: ${STEP_NAMES[step]}`}>
        {STEP_NAMES.map((s, i) => (
          <li key={s} className="min-w-0">
            <span className={cx('block h-1.5 rounded-full transition-colors', i < step ? 'bg-green' : i === step ? 'bg-amber' : 'bg-sunken')} />
            <span className={cx('mt-1.5 block truncate text-[12px] font-semibold', i === step ? 'text-evergreen' : 'text-ink-3')}>{s}</span>
          </li>
        ))}
      </ol>

      {showSummary && <div className="mb-5"><ErrorSummary errors={Object.values(errors).filter(Boolean) as string[]} /></div>}
      {m.error && (
        <div className="mb-5">
          <Callout tone="danger" title="Not sent">
            {m.error}
          </Callout>
        </div>
      )}

      <div key={step} className="animate-rise">
        {step === 0 && (
          <section className="space-y-6" aria-labelledby="s0">
            <h2 id="s0" className="t-h2 text-evergreen">
              How many {unit} can you give?
            </h2>
            <div className="flex items-center gap-4 rounded-[22px] border border-line bg-surface p-4">
              <div className="size-16 shrink-0 overflow-hidden rounded-2xl">
                <Art kind={ART_FOR_MEAL[req.mealType]} decorative />
              </div>
              <div className="min-w-0">
                <p className="t-title">{req.mealType}</p>
                <p className="t-meta">{fmtDate(req.date, today)} · {fmtWindow(req.windowStart, req.windowEnd)} · {req.area}</p>
                <div className="mt-1.5"><VerifiedMark org={org} /></div>
              </div>
            </div>
            <Field label={`Meals you’ll give (1–${fmtNum(p.remaining)})`} hint="Give any amount. Other donors can cover the rest." error={errors.quantity}>
              {(a) => <QuantityStepper id={a.id} describedBy={a['aria-describedby']} invalid={a['aria-invalid']} value={d.quantity} onChange={(v) => set('quantity', v)} max={p.remaining} step={p.remaining > 100 ? 10 : 5} />}
            </Field>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Quick amounts">
              {[10, 25, 50, 100].filter((n) => n < p.remaining).concat(p.remaining).map((n, i) => (
                <button key={i} type="button" onClick={() => set('quantity', String(n))} aria-pressed={d.quantity === String(n)} className={cx('min-h-11 rounded-full border-[1.5px] px-4 t-label transition-colors', d.quantity === String(n) ? 'border-green bg-green text-white' : 'border-line bg-surface hover:border-line-strong')}>
                  {n === p.remaining ? `All ${fmtNum(n)}` : n}
                </button>
              ))}
            </div>
            <div className="rounded-[22px] bg-surface p-4 ring-1 ring-line" aria-live="polite">
              <p className="mb-3 t-label">{qOk ? `With your ${fmtNum(q)}, ${fmtNum(preview.remaining)} ${unit} will still be needed` : `${fmtNum(p.remaining)} of ${fmtNum(p.needed)} ${unit} still needed`}</p>
              <PlateTable p={preview} />
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="space-y-6" aria-labelledby="s1">
            <h2 id="s1" className="t-h2 text-evergreen">
              What food are you giving?
            </h2>
            <Field label="Describe the food" hint="Dish, portion and what’s in each box — e.g. “Chicken biryani with raita and 3 dates”." error={errors.foodDescription}>
              {(a) => <input {...a} value={d.foodDescription} onChange={(e) => set('foodDescription', e.target.value)} className={inputCls} autoComplete="off" />}
            </Field>
            <ChoiceGroup
              name="allergens"
              legend="Does it contain any of these allergens?"
              hint="Required — organizations serve children and elderly people with allergies."
              multiple
              options={[...ALLERGENS.map((a) => ({ value: a, label: a })), { value: NONE_DECLARED, label: NONE_DECLARED }]}
              value={d.allergens}
              onChange={(v) => {
                const arr = v as string[]
                const added = arr.find((x) => !d.allergens.includes(x))
                set('allergens', added === NONE_DECLARED ? [NONE_DECLARED] : arr.filter((x) => x !== NONE_DECLARED))
              }}
              error={errors.allergens}
            />
            <div className="rounded-[22px] border border-line bg-surface p-4">
              <p className="t-label">{org.name} asked for:</p>
              <p className="mt-1 t-small text-ink-2">{[...req.dietary, ...req.packaging].join(' · ')}</p>
              {req.notes && <p className="mt-1 t-small text-ink-3">{req.notes}</p>}
              <div className="mt-4">
                <ChoiceGroup
                  name="meets"
                  legend="Can you meet these requirements?"
                  options={[
                    { value: 'yes', label: 'Yes, all of them' },
                    { value: 'no', label: 'Not all — I’ll explain' },
                  ]}
                  value={d.meetsRequirements}
                  onChange={(v) => set('meetsRequirements', v as 'yes' | 'no')}
                  error={errors.meetsRequirements}
                />
              </div>
              {d.meetsRequirements === 'no' && (
                <div className="mt-4 animate-rise">
                  <Field label="What’s different?" hint="The organization will decide whether it still works for them." error={errors.requirementNote}>
                    {(a) => <textarea {...a} rows={2} value={d.requirementNote} onChange={(e) => set('requirementNote', e.target.value)} className={inputCls} />}
                  </Field>
                </div>
              )}
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="space-y-6" aria-labelledby="s2">
            <h2 id="s2" className="t-h2 text-evergreen">
              Handover & storage
            </h2>
            <ChoiceGroup
              name="handover"
              legend="How will the food reach them?"
              hint={req.handover === 'Either' ? 'This organization accepts either.' : `This organization asked for: ${req.handover}.`}
              options={(req.handover === 'Either' ? (['Donor drops off', 'Organization collects'] as Handover[]) : [req.handover]).map((h) => ({ value: h, label: h === 'Donor drops off' ? 'I’ll drop it off' : 'They (or a volunteer) collect from me' }))}
              value={d.handover}
              onChange={(v) => set('handover', v as Handover)}
              error={errors.handover}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Handover time" hint={`Between ${fmtTime(req.windowStart)} and ${fmtTime(req.windowEnd)}, ${fmtDate(req.date, today, { short: true })}`} error={errors.arrivalTime}>
                {(a) => <input {...a} type="time" min={req.windowStart} max={req.windowEnd} value={d.arrivalTime} onChange={(e) => set('arrivalTime', e.target.value)} className={inputCls} />}
              </Field>
              <Field label="Cooked or packed at" hint="Roughly is fine. Used for the 2-hour food-safety check." error={errors.cookedAt}>
                {(a) => <input {...a} type="time" value={d.cookedAt} onChange={(e) => set('cookedAt', e.target.value)} className={inputCls} />}
              </Field>
            </div>
            <ChoiceGroup
              name="storage"
              legend="How will it be kept until handover?"
              columns
              options={STORAGE.map((s) => ({
                value: s,
                label: s,
                description: { 'Kept hot (above 60°C)': 'Insulated carriers or on a low flame', 'Chilled (below 5°C)': 'Fridge, then reheated by the organization', 'Sealed, shelf-stable': 'Dates, sealed water, packaged snacks', 'Room temperature': 'Only briefly, for cooked food' }[s],
              }))}
              value={d.storage}
              onChange={(v) => set('storage', v as Storage)}
              error={errors.storage}
            />
            {warnings.map((w) => (
              <Callout key={w.text} tone={w.level === 'stop' ? 'danger' : 'warning'} title={w.level === 'stop' ? 'Food-safety risk — change timing or storage' : 'Food-safety reminder'}>
                {w.text}
              </Callout>
            ))}
            <Field label="Preparation details" optional hint="Where it’s cooked, packaging, anything that needs special handling.">
              {(a) => <textarea {...a} rows={2} value={d.preparation} onChange={(e) => set('preparation', e.target.value)} className={inputCls} />}
            </Field>
            <Field label="Note for the organization" optional hint="Vehicle, who’s dropping off, best time to call. Only the receiving organization sees this.">
              {(a) => <input {...a} value={d.donorNote} onChange={(e) => set('donorNote', e.target.value)} className={inputCls} />}
            </Field>
          </section>
        )}

        {step === 3 && (
          <section className="space-y-5" aria-labelledby="s3">
            <h2 id="s3" className="flex items-center gap-2 t-h2 text-evergreen">
              <ShieldCheck className="size-6" aria-hidden /> Food-handling commitments
            </h2>
            <ul className="grid gap-2">
              {SAFETY_POINTS.map((s) => (
                <li key={s} className="flex items-start gap-3 rounded-2xl bg-surface p-3.5 ring-1 ring-line">
                  <Check className="mt-0.5 size-5 shrink-0 text-green" aria-hidden />
                  <span className="t-small text-ink-2">{s}</span>
                </li>
              ))}
            </ul>
            <p className="t-caption">
              Adapted from the <ExternalLink to="https://www.who.int/activities/promoting-safe-food-handling/five-key-to-safer-food">WHO Five Keys to Safer Food</ExternalLink>. Sufra doesn’t inspect or certify food; you and the receiving organization stay responsible for safe handling.
            </p>
            <label className={cx('flex min-h-14 items-start gap-3 rounded-2xl border-[1.5px] p-4 font-semibold', d.safetyAcknowledged ? 'border-green bg-green-soft' : errors.safetyAcknowledged ? 'border-danger bg-danger-soft' : 'border-line bg-surface')}>
              <input type="checkbox" checked={d.safetyAcknowledged} onChange={(e) => set('safetyAcknowledged', e.target.checked)} aria-invalid={!!errors.safetyAcknowledged || undefined} className="mt-0.5 size-5 shrink-0 accent-[#1F5D4E]" />
              I commit to these practices for this contribution.
            </label>
            {errors.safetyAcknowledged && (
              <p className="flex items-center gap-1.5 t-small font-medium text-danger">
                <AlertTriangle className="size-4" aria-hidden /> {errors.safetyAcknowledged}
              </p>
            )}
          </section>
        )}

        {isReview && (
          <section aria-labelledby="s4" className="space-y-5">
            <h2 id="s4" className="t-h2 text-evergreen">
              Check and send
            </h2>
            <div className="overflow-hidden rounded-[24px] border border-line bg-surface">
              <div className="on-dark flex items-center gap-4 bg-evergreen p-5 text-on-dark">
                <div className="min-w-0 flex-1">
                  <p className="t-small text-on-dark-2">You’re pledging</p>
                  <p className="t-metric text-5xl">
                    {fmtNum(q)} <span className="text-2xl">{unitFor(req.mealType, q)}</span>
                  </p>
                  <p className="mt-1 t-small text-on-dark-2">to {org.name}</p>
                </div>
                <div className="size-20 shrink-0 overflow-hidden rounded-2xl">
                  <Art kind={ART_FOR_MEAL[req.mealType]} decorative />
                </div>
              </div>
              <dl className="divide-y divide-line">
                {(
                  [
                    ['Food', d.foodDescription, 1],
                    ['Allergens', d.allergens.join(', '), 1],
                    ['Requirements', d.meetsRequirements === 'yes' ? 'Meets all requirements' : `Differs: ${d.requirementNote}`, 1],
                    ['Handover', `${d.handover} · ${fmtDate(req.date, today, { short: true })} at ${fmtTime(d.arrivalTime)}`, 2],
                    ['Cooked / storage', `${fmtTime(d.cookedAt)} · ${d.storage}`, 2],
                    ['Note', d.donorNote || '—', 2],
                    ['Food-handling', 'Committed', 3],
                  ] as [string, string, number][]
                ).map(([k, v, s]) => (
                  <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 px-5 py-3.5 sm:grid-cols-[160px_minmax(0,1fr)_auto]">
                    <dt className="t-meta sm:t-small">{k}</dt>
                    <dd className="col-start-1 row-start-2 t-title sm:col-start-2 sm:row-start-1">{v}</dd>
                    <dd className="row-span-2 self-center sm:row-span-1">
                      <button onClick={() => setStep(s)} className="inline-flex min-h-10 items-center gap-1 rounded-full px-3 t-label text-green hover:bg-green-soft" aria-label={`Edit ${k}`}>
                        <Pencil className="size-3.5" aria-hidden /> Edit
                      </button>
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="border-t border-line p-5">
                <MealMeter p={preview} unit={unit} />
              </div>
            </div>
            <p className="t-small text-ink-2">After you send: {org.name} reviews your pledge. Your {fmtNum(q)} {unit} are held for this request until they accept, decline or ask a question.</p>
          </section>
        )}
      </div>

      <StickyActions>
        {step > 0 ? (
          <Button variant="quiet" onClick={() => setStep(step - 1)} disabled={m.pending}>
            <ArrowLeft className="size-4.5 rtl:rotate-180" aria-hidden /> Back
          </Button>
        ) : (
          <LinkButton href={href(`/app/r/${req.id}`)} variant="quiet">
            Cancel
          </LinkButton>
        )}
        <span className="flex-1" />
        {isReview ? (
          <Button variant="give" size="lg" onClick={submit} loading={m.pending} loadingText="Sending…">
            <Send className="size-4.5" aria-hidden /> Send pledge
          </Button>
        ) : (
          <Button size="lg" onClick={goNext}>
            Continue <ArrowRight className="size-4.5 rtl:rotate-180" aria-hidden />
          </Button>
        )}
      </StickyActions>
    </AppPage>
  )
}
