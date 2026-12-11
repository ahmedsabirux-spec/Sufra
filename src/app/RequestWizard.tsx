import { useState } from 'react'
import { ArrowLeft, ArrowRight, Pencil, Send, Lock, Info } from '../components/icons.tsx'
import { useMutation, useStore, useSession } from '../lib/store.tsx'
import { DIETARY, PACKAGING, REQUEST_STEPS, contributionsFor, createRequest, draftFromRequest, progressOf, updateRequest, validateRequest, type Errors, type RequestDraft } from '../lib/domain.ts'
import { addDays, todayIso } from '../lib/seed.ts'
import { fmtDate, fmtNum, fmtWindow } from '../lib/format.ts'
import { href, navigate } from '../lib/router.tsx'
import type { Handover, MealType } from '../lib/types.ts'
import { Art, ART_FOR_MEAL } from '../art/MealArt.tsx'
import { Button, Callout, ChoiceGroup, ErrorSummary, Field, LinkButton, cx, inputCls } from '../components/ui.tsx'
import { AppPage, StickyActions } from './AppShell.tsx'

const MEAL_TYPES: { value: MealType; label: string; description: string }[] = [
  { value: 'Packed iftar box', label: 'Packed iftar box', description: 'Individual boxes — rice, protein, dates' },
  { value: 'Hot meal (bulk)', label: 'Hot meal (bulk)', description: 'Degs or containers you portion on site' },
  { value: 'Dates & water', label: 'Dates & water', description: 'Small sealed packs to open the fast' },
  { value: 'Fruit & snacks', label: 'Fruit & snacks', description: 'Fruit cups, juice, light snacks' },
]
const STEPS = [...REQUEST_STEPS.map((s) => s.title), 'Review']

export default function RequestWizard({ editId }: { editId?: string }) {
  const { state } = useStore()
  const { session } = useSession()
  const today = todayIso()
  const org = state.organizations.find((o) => o.id === session!.actorId)!
  const existing = editId ? state.requests.find((r) => r.id === editId && r.orgId === org.id) : undefined
  const [d, setD] = useState<RequestDraft>(() =>
    existing
      ? draftFromRequest(existing)
      : { title: '', mealType: '', mealsNeeded: '', dietary: ['Halal'], packaging: [], notes: '', date: addDays(2), windowStart: '16:30', windowEnd: '18:00', handover: '', area: org.area, coordination: '' },
  )
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState<Errors<RequestDraft>>({})
  const [summary, setSummary] = useState(false)
  const m = useMutation()

  if (org.verification === 'declined')
    return (
      <AppPage title="New request" back="/app/overview">
        <Callout tone="danger" title="Your verification was declined, so you can’t publish requests">
          {org.verifiedNote}
        </Callout>
      </AppPage>
    )
  if (editId && !existing)
    return (
      <AppPage title="Edit request" back="/app/requests">
        <Callout tone="info" title="This request can’t be edited" action={<LinkButton href={href('/app/requests')}>All requests</LinkButton>} />
      </AppPage>
    )

  const p = existing ? progressOf(state, existing, today) : null
  const firm = p ? p.delivered + p.accepted : 0
  const live = existing ? contributionsFor(state, existing.id).filter((c) => ['pending', 'clarification', 'accepted'].includes(c.status)).length : 0
  const set = <K extends keyof RequestDraft>(k: K, v: RequestDraft[K]) => {
    setD((x) => ({ ...x, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }
  const isReview = step === REQUEST_STEPS.length
  const allErrors = () => validateRequest(d, today, { minQuantity: firm || undefined })

  const next = () => {
    const all = allErrors()
    const fields = REQUEST_STEPS[step].fields
    const e: Errors<RequestDraft> = {}
    for (const f of fields) if (all[f]) e[f] = all[f]
    setErrors(e)
    setSummary(Object.keys(e).length > 0)
    if (!Object.keys(e).length) {
      setStep(step + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const publish = async () => {
    const all = allErrors()
    if (Object.keys(all).length) {
      const firstBad = REQUEST_STEPS.findIndex((s) => s.fields.some((f) => all[f]))
      setErrors(all)
      setStep(firstBad)
      setSummary(true)
      return
    }
    await m.run(
      (s) => {
        if (existing) return { state: updateRequest(s, existing.id, org.id, d, today), result: existing.id }
        const r = createRequest(s, org.id, d, today)
        return { state: r.state, result: r.id }
      },
      {
        success: existing ? (live ? `Request updated. ${live} donor${live > 1 ? 's were' : ' was'} notified of the change.` : 'Request updated.') : org.verification === 'verified' ? 'Request published. Donors can see it now.' : 'Request saved. It goes live once you’re verified.',
        onSuccess: (id) => navigate(`/app/requests/${id}`, { replace: true }),
      },
    )
  }

  return (
    <AppPage title={existing ? 'Edit request' : 'New meal request'} back={existing ? `/app/requests/${existing.id}` : '/app/requests'} subtitle={org.name}>
      {org.verification === 'pending' && !existing && (
        <div className="mb-5">
          <Callout tone="warning" title="You can prepare this now — it stays hidden until you’re verified" />
        </div>
      )}
      {existing && live > 0 && (
        <div className="mb-5">
          <Callout tone="info" icon={<Info className="size-5" aria-hidden />} title={`${live} donor${live > 1 ? 's have' : ' has'} live pledges`}>
            Changing the date, time, quantity or requirements notifies them. You can’t reduce the need below {fmtNum(p!.committed)} until you’ve reviewed pending pledges ({fmtNum(firm)} are already accepted or received).
          </Callout>
        </div>
      )}
      <ol className="mb-6 grid grid-cols-5 gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}>
        {STEPS.map((s, i) => (
          <li key={s} className="min-w-0">
            <button type="button" disabled={i > step} onClick={() => setStep(i)} className="block w-full text-start disabled:cursor-default" aria-label={`Go to step ${i + 1}: ${s}`}>
              <span className={cx('block h-1.5 rounded-full', i < step ? 'bg-green' : i === step ? 'bg-amber' : 'bg-sunken')} />
              <span className={cx('mt-1.5 block truncate text-[12px] font-semibold', i === step ? 'text-evergreen' : 'text-ink-3')}>{s}</span>
            </button>
          </li>
        ))}
      </ol>
      {summary && <div className="mb-5"><ErrorSummary errors={Object.values(errors).filter(Boolean) as string[]} /></div>}
      {m.error && <div className="mb-5"><Callout tone="danger" title="Not saved">{m.error}</Callout></div>}

      <div key={step} className="animate-rise space-y-6">
        {step === 0 && (
          <>
            <h2 className="t-h2 text-evergreen">What do you need?</h2>
            <Field label="Request title" hint="What donors will see first, e.g. “Iftar boxes for daily-wage workers at the markaz”." error={errors.title}>
              {(a) => <input {...a} value={d.title} onChange={(e) => set('title', e.target.value)} className={inputCls} />}
            </Field>
            <ChoiceGroup name="mealType" legend="Meal type" columns options={MEAL_TYPES} value={d.mealType} onChange={(v) => set('mealType', v as MealType)} error={errors.mealType} />
            <Field label="How many meals?" hint={firm ? `At least ${fmtNum(firm)} — already accepted or received.` : 'Donors can each give part of this.'} error={errors.mealsNeeded}>
              {(a) => <input {...a} type="number" inputMode="numeric" min={firm || 1} value={d.mealsNeeded} onChange={(e) => set('mealsNeeded', e.target.value)} className={cx(inputCls, 'max-w-48 t-metric !text-2xl')} />}
            </Field>
          </>
        )}
        {step === 1 && (
          <>
            <h2 className="t-h2 text-evergreen">Requirements</h2>
            <ChoiceGroup name="dietary" legend="Dietary requirements" multiple options={DIETARY.map((x) => ({ value: x, label: x }))} value={d.dietary} onChange={(v) => set('dietary', v as string[])} error={errors.dietary} />
            <ChoiceGroup name="packaging" legend="Packaging & handling" hint="Optional — helps donors prepare the right way." multiple options={PACKAGING.map((x) => ({ value: x, label: x }))} value={d.packaging} onChange={(v) => set('packaging', v as string[])} />
            <Field label="What should each meal include?" optional hint="Public. e.g. “Rice with protein, 2–3 dates and a small sealed water bottle.”">
              {(a) => <textarea {...a} rows={3} value={d.notes} onChange={(e) => set('notes', e.target.value)} className={inputCls} />}
            </Field>
          </>
        )}
        {step === 2 && (
          <>
            <h2 className="t-h2 text-evergreen">When</h2>
            <Field label="Date" error={errors.date}>
              {(a) => <input {...a} type="date" min={today} value={d.date} onChange={(e) => set('date', e.target.value)} className={cx(inputCls, 'max-w-64')} />}
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Handovers from" error={errors.windowStart}>
                {(a) => <input {...a} type="time" value={d.windowStart} onChange={(e) => set('windowStart', e.target.value)} className={inputCls} />}
              </Field>
              <Field label="Handovers until" hint="Leave time to portion and serve before maghrib." error={errors.windowEnd}>
                {(a) => <input {...a} type="time" value={d.windowEnd} onChange={(e) => set('windowEnd', e.target.value)} className={inputCls} />}
              </Field>
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <h2 className="t-h2 text-evergreen">Where & how</h2>
            <Field label="General service area" hint="Public — sector or neighbourhood only. Never an address, and never where the people you serve live." error={errors.area}>
              {(a) => <input {...a} value={d.area} onChange={(e) => set('area', e.target.value)} className={inputCls} />}
            </Field>
            <ChoiceGroup
              name="handover"
              legend="How does food reach you?"
              options={(['Either', 'Donor drops off', 'Organization collects'] as Handover[]).map((h) => ({ value: h, label: h === 'Either' ? 'Either — donors drop off, or we collect' : h, description: h === 'Organization collects' ? 'You or a Sufra volunteer collects' : undefined }))}
              value={d.handover}
              onChange={(v) => set('handover', v as Handover)}
              error={errors.handover}
            />
            <Field
              label={
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="size-4 text-green" aria-hidden /> Private handover instructions
                </span>
              }
              hint="Only shared with donors you accept and assigned volunteers: gate, contact person, how boxes are counted."
              error={errors.coordination}
            >
              {(a) => <textarea {...a} rows={3} value={d.coordination} onChange={(e) => set('coordination', e.target.value)} className={inputCls} />}
            </Field>
            <Callout tone="neutral">Don’t include names, photos or addresses of the people receiving meals. Sufra never needs them.</Callout>
          </>
        )}
        {isReview && (
          <>
            <h2 className="t-h2 text-evergreen">Review and {existing ? 'save' : 'publish'}</h2>
            <div className="overflow-hidden rounded-[14px] border border-line bg-surface">
              <div className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-4 border-b border-line p-4">
                <div className="aspect-square overflow-hidden rounded-2xl">{d.mealType && <Art kind={ART_FOR_MEAL[d.mealType as MealType]} decorative />}</div>
                <div className="min-w-0">
                  <p className="t-h3 text-evergreen">{d.title}</p>
                  <p className="t-small text-ink-2">
                    {fmtNum(Number(d.mealsNeeded))} × {d.mealType}
                  </p>
                </div>
              </div>
              <dl className="divide-y divide-line">
                {(
                  [
                    ['Requirements', [...d.dietary, ...d.packaging].join(' · ') || '—', 1],
                    ['Meal details', d.notes || '—', 1],
                    ['When', `${fmtDate(d.date, today)} · ${fmtWindow(d.windowStart, d.windowEnd)}`, 2],
                    ['Area (public)', d.area, 3],
                    ['Handover', d.handover, 3],
                    ['Private instructions', d.coordination, 3],
                  ] as [string, string, number][]
                ).map(([k, v, s]) => (
                  <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 px-5 py-3.5 sm:grid-cols-[170px_minmax(0,1fr)_auto]">
                    <dt className="t-meta">{k}</dt>
                    <dd className="col-start-1 row-start-2 t-small text-ink sm:col-start-2 sm:row-start-1">{v}</dd>
                    <dd className="row-span-2 self-center sm:row-span-1">
                      <button onClick={() => setStep(s)} className="inline-flex min-h-10 items-center gap-1 rounded-full px-3 t-label text-green hover:bg-green-soft" aria-label={`Edit ${k}`}>
                        <Pencil className="size-3.5" aria-hidden /> Edit
                      </button>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </>
        )}
      </div>

      <StickyActions>
        {step > 0 ? (
          <Button variant="quiet" onClick={() => setStep(step - 1)} disabled={m.pending}>
            <ArrowLeft className="size-4.5 rtl:rotate-180" aria-hidden /> Back
          </Button>
        ) : (
          <LinkButton variant="quiet" href={href(existing ? `/app/requests/${existing.id}` : '/app/requests')}>
            Cancel
          </LinkButton>
        )}
        <span className="flex-1" />
        {isReview ? (
          <Button variant="give" size="lg" onClick={publish} loading={m.pending} loadingText={existing ? 'Saving…' : 'Publishing…'}>
            <Send className="size-4.5" aria-hidden /> {existing ? 'Save changes' : org.verification === 'verified' ? 'Publish request' : 'Save request'}
          </Button>
        ) : (
          <Button size="lg" onClick={next}>
            Continue <ArrowRight className="size-4.5 rtl:rotate-180" aria-hidden />
          </Button>
        )}
      </StickyActions>
    </AppPage>
  )
}
