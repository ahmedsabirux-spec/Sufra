import { useRef, useState } from 'react'
import { ArrowLeft, Send } from 'lucide-react'
import { useStore } from '../lib/store.tsx'
import { createRequest, validateRequest, type Errors, type RequestDraft } from '../lib/domain.ts'
import { addDays, todayIso } from '../lib/seed.ts'
import { href, navigate } from '../lib/router.tsx'
import type { Handover, MealType } from '../lib/types.ts'
import { Button, Callout, Card, Field, PageHeader, cx, inputCls } from '../components/ui.tsx'
import { NeedsRole } from './NeedsRole.tsx'

const MEAL_TYPES: MealType[] = ['Packed iftar box', 'Hot meal (bulk)', 'Dates & water', 'Fruit & snacks']
const HANDOVERS: Handover[] = ['Either', 'Donor drops off', 'Organization collects']
const REQS = ['Halal', 'Individually packed', 'Include dates & water', 'Vegetarian', 'Nut-free', 'Sealed water']

export default function NewRequest() {
  const { state, session, update, toast } = useStore()
  const today = todayIso()
  const org = session?.role === 'organization' ? state.organizations.find((o) => o.id === session.actorId) : undefined
  const formRef = useRef<HTMLFormElement>(null)
  const [errors, setErrors] = useState<Errors<RequestDraft>>({})
  const [d, setD] = useState<RequestDraft>({
    title: '',
    mealType: '',
    mealsNeeded: '',
    date: addDays(2),
    windowStart: '16:30',
    windowEnd: '18:00',
    handover: '',
    area: org?.area ?? '',
    requirements: ['Halal'],
    notes: '',
    coordination: '',
  })
  if (!org) return <NeedsRole role="organization" />

  const set = <K extends keyof RequestDraft>(k: K, v: RequestDraft[K]) => {
    setD((x) => ({ ...x, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }))
  }
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs = validateRequest(d, today)
    setErrors(errs)
    if (Object.keys(errs).length) {
      requestAnimationFrame(() => (formRef.current?.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus())
      return
    }
    const r = createRequest(state, org.id, d)
    update(() => r.state)
    toast('Request published. Donors can now see it and pledge.')
    navigate(`/r/${r.id}`)
  }

  return (
    <div className="mx-auto max-w-2xl">
      <a href={href('/org')} className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-green hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> Organization dashboard
      </a>
      <PageHeader eyebrow={org.name} title="Post a meal request">
        Say exactly what you need. Donors can each give part of it, and Sufra keeps the count.
      </PageHeader>

      <form ref={formRef} onSubmit={submit} noValidate className="space-y-6">
        <Card as="section" className="space-y-5 p-5">
          <h2 className="text-xl font-semibold">The need</h2>
          <Field label="Request title" hint="e.g. “Community iftar: 200 meals needed for Friday”" error={errors.title}>
            {(a) => <input {...a} value={d.title} onChange={(e) => set('title', e.target.value)} className={inputCls} />}
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Meal type" error={errors.mealType}>
              {(a) => (
                <select {...a} value={d.mealType} onChange={(e) => set('mealType', e.target.value as MealType)} className={inputCls}>
                  <option value="">Choose…</option>
                  {MEAL_TYPES.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Number of meals needed" error={errors.mealsNeeded}>
              {(a) => <input {...a} type="number" inputMode="numeric" min={1} value={d.mealsNeeded} onChange={(e) => set('mealsNeeded', e.target.value)} className={cx(inputCls, 'text-lg font-semibold')} />}
            </Field>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Food requirements</legend>
            <div className="flex flex-wrap gap-2">
              {REQS.map((r) => {
                const on = d.requirements.includes(r)
                return (
                  <button
                    type="button"
                    key={r}
                    aria-pressed={on}
                    onClick={() => set('requirements', on ? d.requirements.filter((x) => x !== r) : [...d.requirements, r])}
                    className={cx('min-h-10 rounded-full border px-3.5 text-sm font-semibold transition-colors', on ? 'border-green bg-green text-white' : 'border-line bg-white hover:border-green/50')}
                  >
                    {r}
                  </button>
                )
              })}
            </div>
          </fieldset>
          <Field label="What the meal should include" optional hint="Public. Shown to every donor.">
            {(a) => <textarea {...a} rows={3} value={d.notes} onChange={(e) => set('notes', e.target.value)} className={inputCls} placeholder="e.g. Rice with protein, 2–3 dates and a small water bottle per box." />}
          </Field>
        </Card>

        <Card as="section" className="space-y-5 p-5">
          <h2 className="text-xl font-semibold">When & where</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Date" error={errors.date}>
              {(a) => <input {...a} type="date" min={today} value={d.date} onChange={(e) => set('date', e.target.value)} className={inputCls} />}
            </Field>
            <Field label="Handover from" error={errors.windowStart}>
              {(a) => <input {...a} type="time" value={d.windowStart} onChange={(e) => set('windowStart', e.target.value)} className={inputCls} />}
            </Field>
            <Field label="Until">
              {(a) => <input {...a} type="time" value={d.windowEnd} onChange={(e) => set('windowEnd', e.target.value)} className={inputCls} />}
            </Field>
          </div>
          <Field label="Collection or delivery" error={errors.handover}>
            {(a) => (
              <select {...a} value={d.handover} onChange={(e) => set('handover', e.target.value as Handover)} className={inputCls}>
                <option value="">Choose…</option>
                {HANDOVERS.map((h) => (
                  <option key={h} value={h}>
                    {h === 'Either' ? 'Either: donors drop off, or we collect' : h}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="General service area" hint="Sector or neighbourhood only. Never a beneficiary’s address." error={errors.area}>
            {(a) => <input {...a} value={d.area} onChange={(e) => set('area', e.target.value)} className={inputCls} />}
          </Field>
          <Field label="Coordination instructions" hint="Private. Shared only with donors you accept (gate, contact person, what to bring)." error={errors.coordination}>
            {(a) => <textarea {...a} rows={3} value={d.coordination} onChange={(e) => set('coordination', e.target.value)} className={inputCls} placeholder="e.g. Side gate on the service road. Ask for Br. Hamza at the iftar table." />}
          </Field>
        </Card>

        <Callout tone="info">Don’t include names, photos or addresses of the people receiving meals. Sufra never needs them.</Callout>
        <div className="flex justify-end">
          <Button type="submit" variant="amber" className="min-h-12 w-full px-6 text-base sm:w-auto">
            <Send className="size-4.5" aria-hidden /> Publish request
          </Button>
        </div>
      </form>
    </div>
  )
}
