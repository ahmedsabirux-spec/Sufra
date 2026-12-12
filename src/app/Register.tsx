import { useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, FileCheck2, Lock, Trash2, Upload } from 'lucide-react'
import { useStore, useMutation } from '../lib/store.tsx'
import { href, navigate } from '../lib/router.tsx'
import type { Donor, Organization, OrgDocument, Role, Volunteer } from '../lib/types.ts'
import {
  AVAILABILITY_DAYS,
  AVAILABILITY_SLOTS,
  ORG_STEPS,
  registerDonor,
  registerOrganization,
  registerVolunteer,
  validateDonor,
  validateOrg,
  validateVolunteer,
  type DonorDraft,
  type OrgDraft,
  type VolunteerDraft,
} from '../lib/accounts.ts'
import { Button, Callout, ChoiceGroup, ErrorSummary, Field, inputCls, cx } from '../components/ui.tsx'
import { Logo } from '../components/Brand.tsx'
import { HOME_FOR } from './AppShell.tsx'

type Role3 = Exclude<Role, 'admin'>

export default function Register({ query }: { query: URLSearchParams }) {
  const role = (query.get('role') as Role3) || 'donor'
  const next = query.get('next')
  return (
    <div className="min-h-dvh bg-canvas">
      <div className="mx-auto max-w-[680px] px-5 pb-16 pt-safe sm:px-8">
        <div className="flex items-center justify-between py-5">
          <Logo />
          <a href={href(`/app/welcome?mode=join${next ? `&next=${encodeURIComponent(next)}` : ''}`)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 t-label text-green hover:bg-green-soft">
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden /> Change role
          </a>
        </div>
        {role === 'donor' && <DonorForm next={next} />}
        {role === 'volunteer' && <VolunteerForm />}
        {role === 'organization' && <OrgOnboarding />}
        <p className="mt-8 flex items-start gap-2 t-caption">
          <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Demo environment: accounts are kept in this browser’s simulated backend, with passwords stored hashed. The production build moves them to Supabase Auth.
        </p>
      </div>
    </div>
  )
}

function useFinish() {
  const { signIn, toast } = useStore()
  return (r: { role: Role; actorId: string }, msg: string, next?: string | null) => {
    signIn(r.role, r.actorId)
    toast(msg, 'success')
    setTimeout(() => navigate(next && r.role === 'donor' ? next : HOME_FOR[r.role], { replace: true }), 0)
  }
}

function Heading({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <div className="mb-6">
      <p className="t-eyebrow">{eyebrow}</p>
      <h1 className="mt-1 t-h1 text-evergreen">{title}</h1>
      <p className="mt-2 t-body text-ink-2">{children}</p>
    </div>
  )
}

function CredentialFields<T extends { name: string; email: string; password: string }>({ d, set, e, nameLabel = 'Your full name' }: { d: T; set: (p: Partial<T>) => void; e: Partial<Record<keyof T, string>>; nameLabel?: string }) {
  return (
    <>
      <Field label={nameLabel} error={e.name}>
        {(a) => <input {...a} autoComplete="name" value={d.name} onChange={(x) => set({ name: x.target.value } as Partial<T>)} className={inputCls} />}
      </Field>
      <Field label="Email" hint="You’ll log in with this. Sufra never shows it to other people." error={e.email}>
        {(a) => <input {...a} type="email" inputMode="email" autoComplete="email" value={d.email} onChange={(x) => set({ email: x.target.value } as Partial<T>)} className={inputCls} />}
      </Field>
      <Field label="Password" hint="At least 8 characters." error={e.password}>
        {(a) => <input {...a} type="password" autoComplete="new-password" value={d.password} onChange={(x) => set({ password: x.target.value } as Partial<T>)} className={inputCls} />}
      </Field>
    </>
  )
}

/* ------------------------------------------------------------------ Donor */
function DonorForm({ next }: { next: string | null }) {
  const { state } = useStore()
  const [d, setD] = useState<DonorDraft>({ name: '', email: '', password: '', kind: 'Individual', area: '' })
  const [tried, setTried] = useState(false)
  const m = useMutation()
  const finish = useFinish()
  const e = tried ? validateDonor(state, d) : {}
  const submit = async (ev: FormEvent) => {
    ev.preventDefault()
    setTried(true)
    if (Object.keys(validateDonor(state, d)).length) return
    const r = await m.run((s) => registerDonor(s, d))
    if (r) finish(r, `Welcome to Sufra, ${d.name.split(' ')[0]}. Here are the needs closing soonest.`, next)
  }
  return (
    <form onSubmit={submit} noValidate className="animate-rise">
      <Heading eyebrow="Create a donor account" title="Give meals where they’re needed">
        {next ? 'Create your account and we’ll take you straight back to the request you chose.' : 'Pledge part of a real need, get private drop-off details once it’s accepted, and see when your meals reach the table.'}
      </Heading>
      <div className="grid gap-5">
        <ErrorSummary errors={Object.values(e).filter(Boolean) as string[]} />
        <CredentialFields d={d} set={(p) => setD({ ...d, ...p })} e={e} />
        <ChoiceGroup
          name="kind"
          legend="You’re giving as"
          options={(['Individual', 'Restaurant', 'Caterer', 'Business'] as Donor['kind'][]).map((k) => ({ value: k, label: k === 'Individual' ? 'An individual or family' : `A ${k.toLowerCase()}` }))}
          value={d.kind}
          onChange={(v) => setD({ ...d, kind: v as Donor['kind'] })}
          columns
        />
        <Field label="Your area" hint="General area only, e.g. F-10, Islamabad. Used to show nearby needs." error={e.area}>
          {(a) => <input {...a} autoComplete="address-level2" value={d.area} onChange={(x) => setD({ ...d, area: x.target.value })} className={inputCls} />}
        </Field>
        <Button type="submit" size="lg" variant="give" loading={m.pending} loadingText="Creating your account…">
          Create donor account <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
        </Button>
        {m.error && <p className="t-small text-danger">{m.error}</p>}
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ Volunteer */
function VolunteerForm() {
  const { state } = useStore()
  const verified = state.organizations.filter((o) => o.verification === 'verified')
  const [d, setD] = useState<VolunteerDraft>({ name: '', email: '', password: '', area: '', transport: 'Motorbike', availability: [], orgIds: [] })
  const [tried, setTried] = useState(false)
  const m = useMutation()
  const finish = useFinish()
  const e = tried ? validateVolunteer(state, d) : {}
  const days = d.availability.filter((x) => (AVAILABILITY_DAYS as readonly string[]).includes(x))
  const slots = d.availability.filter((x) => (AVAILABILITY_SLOTS as readonly string[]).includes(x))
  const submit = async (ev: FormEvent) => {
    ev.preventDefault()
    setTried(true)
    if (Object.keys(validateVolunteer(state, d)).length) return
    const r = await m.run((s) => registerVolunteer(s, d))
    if (r) finish(r, `Application sent to ${d.orgIds.length === 1 ? 'the organization' : `${d.orgIds.length} organizations`}. You’ll see tasks once one approves you.`)
  }
  return (
    <form onSubmit={submit} noValidate className="animate-rise">
      <Heading eyebrow="Volunteer with Sufra" title="Collect and deliver iftar meals">
        Organizations approve their own volunteers. Once approved, you’ll see collection tasks in your area and times, with pickup details shown only after you accept one.
      </Heading>
      <div className="grid gap-5">
        <ErrorSummary errors={Object.values(e).filter(Boolean) as string[]} />
        <CredentialFields d={d} set={(p) => setD({ ...d, ...p })} e={e} />
        <Field label="Area you can cover" hint="e.g. G-10, Islamabad" error={e.area}>
          {(a) => <input {...a} value={d.area} onChange={(x) => setD({ ...d, area: x.target.value })} className={inputCls} />}
        </Field>
        <ChoiceGroup name="transport" legend="How you get around" options={(['Motorbike', 'Car', 'On foot'] as Volunteer['transport'][]).map((k) => ({ value: k, label: k }))} value={d.transport} onChange={(v) => setD({ ...d, transport: v as Volunteer['transport'] })} columns />
        <ChoiceGroup name="days" legend="Days you’re usually free" options={AVAILABILITY_DAYS.map((k) => ({ value: k, label: k }))} value={days} multiple onChange={(v) => setD({ ...d, availability: [...(v as string[]), ...slots] })} columns error={e.availability && !days.length ? e.availability : undefined} />
        <ChoiceGroup name="slots" legend="Times you can help" options={AVAILABILITY_SLOTS.map((k) => ({ value: k, label: k }))} value={slots} multiple onChange={(v) => setD({ ...d, availability: [...days, ...(v as string[])] })} error={e.availability && days.length && !slots.length ? e.availability : undefined} />
        <ChoiceGroup
          name="orgs"
          legend="Organizations to volunteer with"
          hint="Only verified organizations are listed. Each one reviews your application."
          options={verified.map((o) => ({ value: o.id, label: o.name, description: `${o.kind} · ${o.area}` }))}
          value={d.orgIds}
          multiple
          onChange={(v) => setD({ ...d, orgIds: v as string[] })}
          error={e.orgIds}
        />
        <Button type="submit" size="lg" loading={m.pending} loadingText="Sending your application…">
          Create account and apply <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
        </Button>
        {m.error && <p className="t-small text-danger">{m.error}</p>}
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ Organization onboarding */
const DOC_KINDS: OrgDocument['kind'][] = ['Registration certificate', 'Letter on letterhead', 'Premises photo']

function OrgOnboarding() {
  const { state } = useStore()
  const [d, setD] = useState<OrgDraft>({ name: '', email: '', password: '', orgName: '', kind: 'Masjid', phone: '', area: '', about: '', servesSince: '', regNumber: '', documents: [] })
  const [step, setStep] = useState(0)
  const [tried, setTried] = useState<boolean[]>([false, false, false, false])
  const m = useMutation()
  const finish = useFinish()
  const all = validateOrg(state, d)
  const stepFields = ORG_STEPS[step].fields
  const e = tried[step] ? Object.fromEntries(Object.entries(all).filter(([k]) => (stepFields as string[]).includes(k))) as Partial<Record<keyof OrgDraft, string>> : {}
  const set = (p: Partial<OrgDraft>) => setD({ ...d, ...p })

  const goNext = () => {
    const t = [...tried]
    t[step] = true
    setTried(t)
    const errs = Object.keys(all).filter((k) => (stepFields as string[]).includes(k))
    if (errs.length) return
    setStep(step + 1)
    window.scrollTo({ top: 0 })
  }
  const submit = async () => {
    if (Object.keys(all).length) {
      const first = ORG_STEPS.findIndex((s) => s.fields.some((f) => all[f]))
      setTried(tried.map((_, i) => i <= first || tried[i]))
      setStep(first)
      return
    }
    const r = await m.run((s) => registerOrganization(s, d))
    if (r) finish(r, `${d.orgName} is registered. The Sufra team will review your documents; you can prepare requests meanwhile.`)
  }
  const addFiles = (kind: OrgDocument['kind'], files: FileList | null) => {
    if (!files?.length) return
    const added = Array.from(files).map((f) => ({ kind, fileName: f.name, sizeKb: Math.max(1, Math.round(f.size / 1024)) }))
    set({ documents: [...d.documents, ...added] })
  }

  return (
    <div className="animate-rise">
      <Heading eyebrow="Register an organization" title="Get verified, then publish your needs">
        Sufra checks every organization before donors see its requests. It takes four short steps; documents stay private to you and the Sufra team.
      </Heading>
      <ol className="mb-7 grid grid-cols-4 gap-2" aria-label="Registration steps">
        {ORG_STEPS.map((s, i) => (
          <li key={s.title} aria-current={i === step ? 'step' : undefined} className="min-w-0">
            <span className={cx('block h-1.5 rounded-full', i < step ? 'bg-green' : i === step ? 'bg-amber' : 'bg-line')} />
            <span className={cx('mt-1.5 block truncate t-caption', i === step && 'font-semibold !text-ink')}>
              {i + 1}. {s.title}
            </span>
          </li>
        ))}
      </ol>

      <div className="grid gap-5">
        <ErrorSummary errors={Object.values(e).filter(Boolean) as string[]} />
        {step === 0 && (
          <>
            <Field label="Organization name" error={e.orgName}>
              {(a) => <input {...a} value={d.orgName} onChange={(x) => set({ orgName: x.target.value })} className={inputCls} />}
            </Field>
            <ChoiceGroup name="okind" legend="Type of organization" options={(['Masjid', 'Community kitchen', 'Charity'] as Organization['kind'][]).map((k) => ({ value: k, label: k }))} value={d.kind} onChange={(v) => set({ kind: v as Organization['kind'] })} columns />
            <CredentialFields d={d} set={set} e={e} nameLabel="Coordinator’s full name" />
            <Field label="Coordinator’s phone" hint="For the Sufra team’s verification call only." error={e.phone}>
              {(a) => <input {...a} type="tel" inputMode="tel" autoComplete="tel" value={d.phone} onChange={(x) => set({ phone: x.target.value })} className={inputCls} />}
            </Field>
          </>
        )}
        {step === 1 && (
          <>
            <Field label="General service area" hint="Sector and city, e.g. G-9, Islamabad. Shown publicly. Never a home address." error={e.area}>
              {(a) => <input {...a} value={d.area} onChange={(x) => set({ area: x.target.value })} className={inputCls} />}
            </Field>
            <Field label="Who you serve and how" hint="Donors read this on your profile. No names or photos of the people you feed." error={e.about}>
              {(a) => <textarea {...a} rows={4} value={d.about} onChange={(x) => set({ about: x.target.value })} className={inputCls} />}
            </Field>
            <Field label="Serving food since (year)" error={e.servesSince}>
              {(a) => <input {...a} inputMode="numeric" maxLength={4} value={d.servesSince} onChange={(x) => set({ servesSince: x.target.value.replace(/\D/g, '') })} className={cx(inputCls, 'max-w-40')} />}
            </Field>
          </>
        )}
        {step === 2 && (
          <>
            <Field label="Registration number" optional hint="From your trust, society or charity registration. Leave blank if you’ll upload a letter on letterhead instead." error={e.regNumber}>
              {(a) => <input {...a} value={d.regNumber} onChange={(x) => set({ regNumber: x.target.value })} className={inputCls} />}
            </Field>
            <fieldset aria-describedby={e.documents ? 'docs-err' : undefined}>
              <legend className="t-label">Documents</legend>
              <p className="mt-0.5 t-small text-ink-3">Required: a registration certificate or a letter on letterhead (for a masjid committee). Recommended: a photo of your kitchen or premises. PDF, JPG or PNG, up to 10 MB each.</p>
              <ul className="mt-3 grid gap-2.5">
                {DOC_KINDS.map((k) => (
                  <li key={k} className="rounded-2xl border border-line bg-surface p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="t-title">{k}</span>
                      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-green/45 px-4 t-label text-green focus-within:outline focus-within:outline-3 focus-within:outline-amber-strong hover:bg-green-soft">
                        <Upload className="size-4" aria-hidden /> Add file
                        <input type="file" accept=".pdf,image/jpeg,image/png" className="sr-only" onChange={(x) => { addFiles(k, x.target.files); x.target.value = '' }} aria-label={`Add ${k}`} />
                      </label>
                    </div>
                    {d.documents.filter((x) => x.kind === k).map((x, i) => (
                      <div key={x.fileName + i} className="mt-2.5 flex items-center gap-2 rounded-xl bg-green-soft/60 px-3 py-2 t-small">
                        <FileCheck2 className="size-4 shrink-0 text-green" aria-hidden />
                        <span className="min-w-0 flex-1 truncate">{x.fileName}</span>
                        <span className="t-caption">{x.sizeKb >= 1024 ? `${(x.sizeKb / 1024).toFixed(1)} MB` : `${x.sizeKb} KB`}</span>
                        <button type="button" onClick={() => set({ documents: d.documents.filter((y) => y !== x) })} className="grid size-9 place-items-center rounded-full text-ink-3 hover:bg-white hover:text-danger" aria-label={`Remove ${x.fileName}`}>
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </div>
                    ))}
                  </li>
                ))}
              </ul>
              {e.documents && <p id="docs-err" className="mt-2 t-small font-medium text-danger">{e.documents}</p>}
            </fieldset>
            <Callout tone="neutral" icon={<Lock className="size-5" aria-hidden />} title="Who sees these files">
              Only your organization and the Sufra team. In this demo, Sufra records each file’s name and size; the production build stores files in a private bucket.
            </Callout>
          </>
        )}
        {step === 3 && (
          <>
            <dl className="divide-y divide-line rounded-[22px] border border-line bg-surface">
              {[
                ['Organization', `${d.orgName} · ${d.kind}`],
                ['Coordinator', `${d.name} · ${d.phone}`],
                ['Login email', d.email],
                ['Service area', d.area],
                ['About', d.about],
                ['Serving since', d.servesSince],
                ['Registration number', d.regNumber || 'Not provided (letter on letterhead attached)'],
                ['Documents', d.documents.map((x) => `${x.kind}: ${x.fileName}`).join('\n')],
              ].map(([k, v]) => (
                <div key={k} className="grid gap-1 p-4 sm:grid-cols-[180px_minmax(0,1fr)]">
                  <dt className="t-label text-ink-3">{k}</dt>
                  <dd className="whitespace-pre-line t-body">{v}</dd>
                </div>
              ))}
            </dl>
            <Callout tone="info" title="What happens next">
              Your account opens straight away. Requests you prepare stay hidden from donors until the Sufra team verifies your documents, usually within 48 hours. If something is missing, you’ll see the reason and can resubmit.
            </Callout>
          </>
        )}
        <div className="flex flex-wrap justify-between gap-3 pt-2">
          {step > 0 ? (
            <Button variant="secondary" size="lg" onClick={() => setStep(step - 1)}>
              <ArrowLeft className="size-5 rtl:rotate-180" aria-hidden /> Back
            </Button>
          ) : (
            <span />
          )}
          {step < 3 ? (
            <Button size="lg" onClick={goNext}>
              Continue to {ORG_STEPS[step + 1].title.toLowerCase()} <ArrowRight className="size-5 rtl:rotate-180" aria-hidden />
            </Button>
          ) : (
            <Button size="lg" variant="give" loading={m.pending} loadingText="Submitting…" onClick={submit}>
              <Check className="size-5" aria-hidden /> Submit for verification
            </Button>
          )}
        </div>
        {m.error && <p className="t-small text-danger">{m.error}</p>}
      </div>
    </div>
  )
}
