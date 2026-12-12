import { useEffect, useId, useRef, type ReactNode, type ButtonHTMLAttributes, type AnchorHTMLAttributes } from 'react'
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  CircleDashed,
  CircleSlash,
  Clock3,
  HelpCircle,
  Info,
  Loader2,
  Minus,
  Plus,
  ShieldX,
  Truck,
  WifiOff,
  X,
  XCircle,
  PackageCheck,
  Hourglass,
  Ban,
  Flame,
} from 'lucide-react'
import type { ContributionStatus, Organization } from '../lib/types.ts'
import type { RequestProgress, RequestStatus } from '../lib/domain.ts'
import { fmtNum } from '../lib/format.ts'
import { useStore } from '../lib/store.tsx'
import { useT } from '../lib/i18n.ts'
import { Art, type ArtKind } from '../art/MealArt.tsx'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/* ------------------------------------------------------------------ Buttons */
type Variant = 'primary' | 'give' | 'secondary' | 'ghost' | 'danger' | 'inverse' | 'quiet'
type Size = 'sm' | 'md' | 'lg'
const btnBase =
  'font-display tracking-[-0.01em] relative inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold transition-[background-color,border-color,color,transform,box-shadow] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 whitespace-nowrap'
const btnSize: Record<Size, string> = { sm: 'min-h-10 px-3.5 text-sm', md: 'min-h-11 px-5 text-[15px]', lg: 'min-h-13 px-6 text-base' }
const btnVar: Record<Variant, string> = {
  primary: 'bg-green text-white hover:bg-evergreen shadow-[inset_0_-2px_0_rgb(0_0_0/0.15)]',
  give: 'bg-amber text-ink hover:bg-amber-strong shadow-[inset_0_-2px_0_rgb(0_0_0/0.12)]',
  secondary: 'border-[1.5px] border-green/45 bg-surface text-green hover:border-green hover:bg-green-soft',
  ghost: 'text-green hover:bg-green-soft',
  quiet: 'text-ink-2 hover:bg-sunken',
  danger: 'border-[1.5px] border-danger/40 bg-surface text-danger hover:bg-danger-soft',
  inverse: 'bg-canvas text-evergreen hover:bg-white',
}
type BtnProps = { variant?: Variant; size?: Size; loading?: boolean; loadingText?: string }
export function Button({ variant = 'primary', size = 'md', loading, loadingText, className, children, disabled, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & BtnProps) {
  return (
    <button {...p} disabled={disabled || loading} aria-busy={loading || undefined} className={cx(btnBase, btnSize[size], btnVar[variant], className)}>
      {loading ? (
        <>
          <Loader2 className="size-4.5 animate-spin" aria-hidden />
          <span>{loadingText ?? 'Saving…'}</span>
        </>
      ) : (
        children
      )}
    </button>
  )
}
export function LinkButton({ variant = 'primary', size = 'md', className, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; size?: Size }) {
  return <a {...p} className={cx(btnBase, btnSize[size], btnVar[variant], className)} />
}
export function IconButton({ label, children, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button {...p} aria-label={label} title={label} className={cx('grid size-11 shrink-0 place-items-center rounded-full text-ink-2 transition-colors hover:bg-sunken', className)}>
      {children}
    </button>
  )
}

/* ------------------------------------------------------------------ Badges & status */
type Tone = 'neutral' | 'green' | 'amber' | 'clay' | 'success' | 'warning' | 'danger' | 'info' | 'solid' | 'outline'
const tones: Record<Tone, string> = {
  neutral: 'bg-sunken text-ink-2',
  green: 'bg-green-soft text-green',
  amber: 'bg-amber-soft text-amber-ink',
  clay: 'bg-clay-soft text-clay',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
  solid: 'bg-evergreen text-on-dark',
  outline: 'border border-line-strong text-ink-2',
}
export function Badge({ children, tone = 'neutral', className, icon }: { children: ReactNode; tone?: Tone; className?: string; icon?: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-xs font-semibold whitespace-nowrap [&>svg]:size-3.5 [&>svg]:shrink-0', tones[tone], className)}>
      {icon}
      {children}
    </span>
  )
}

export const CONTRIBUTION_META: Record<ContributionStatus, { label: string; tone: Tone; icon: typeof Clock3 }> = {
  pending: { label: 'Awaiting review', tone: 'amber', icon: Hourglass },
  clarification: { label: 'Question asked', tone: 'info', icon: HelpCircle },
  accepted: { label: 'Accepted', tone: 'green', icon: CheckCircle2 },
  completed: { label: 'Received', tone: 'solid', icon: PackageCheck },
  declined: { label: 'Declined', tone: 'danger', icon: XCircle },
  cancelled: { label: 'Cancelled', tone: 'neutral', icon: Ban },
  not_received: { label: 'Not received', tone: 'danger', icon: CircleSlash },
}
export function ContributionPill({ status, partial }: { status: ContributionStatus; partial?: boolean }) {
  const t = useT()
  const m = CONTRIBUTION_META[status]
  return (
    <Badge tone={m.tone} icon={<m.icon aria-hidden />}>
      {partial && status === 'completed' ? 'Partly received' : t(m.label)}
    </Badge>
  )
}

export const REQUEST_META: Record<RequestStatus, { label: string; tone: Tone; icon: typeof Clock3 }> = {
  open: { label: 'Open', tone: 'amber', icon: Clock3 },
  'fully-pledged': { label: 'Fully pledged', tone: 'info', icon: Hourglass },
  fulfilled: { label: 'Fulfilled', tone: 'green', icon: CheckCircle2 },
  delivered: { label: 'Delivered', tone: 'solid', icon: PackageCheck },
  closed: { label: 'Closed', tone: 'neutral', icon: Ban },
  cancelled: { label: 'Cancelled', tone: 'danger', icon: XCircle },
  expired: { label: 'Date passed', tone: 'neutral', icon: Clock3 },
  held: { label: 'Awaiting verification', tone: 'warning', icon: CircleDashed },
}
export function RequestPill({ p }: { p: Pick<RequestProgress, 'status' | 'urgent'> }) {
  const t = useT()
  if (p.urgent)
    return (
      <Badge tone="clay" icon={<Flame aria-hidden />}>
        {t('Urgent')}
      </Badge>
    )
  const m = REQUEST_META[p.status]
  return (
    <Badge tone={m.tone} icon={<m.icon aria-hidden />}>
      {t(m.label)}
    </Badge>
  )
}

export function VerifiedMark({ org, withNote, onDark }: { org: Organization; withNote?: boolean; onDark?: boolean }) {
  const t = useT()
  const v = org.verification
  return (
    <span className="inline-flex flex-col items-start gap-1">
      {v === 'verified' ? (
        <Badge tone={onDark ? 'solid' : 'green'} icon={<BadgeCheck aria-hidden />}>
          {t('Verified')} {org.kind.toLowerCase()}
        </Badge>
      ) : v === 'pending' ? (
        <Badge tone="warning" icon={<CircleDashed aria-hidden />}>
          Verification pending
        </Badge>
      ) : (
        <Badge tone="danger" icon={<ShieldX aria-hidden />}>
          Verification declined
        </Badge>
      )}
      {withNote && <span className="t-caption max-w-prose">{org.verifiedNote}</span>}
    </span>
  )
}

export function Avatar({ name, tone = '#1F5D4E', size = 40, square }: { name: string; tone?: string; size?: number; square?: boolean }) {
  const letters = name
    .split(/[\s&-]+/)
    .filter((w) => /^[A-Z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
  return (
    <span
      aria-hidden
      className={cx('grid shrink-0 place-items-center font-display font-semibold text-white', square ? 'rounded-[30%]' : 'rounded-full')}
      style={{ width: size, height: size, background: tone, fontSize: size * 0.38 }}
    >
      {letters}
    </span>
  )
}

/* ------------------------------------------------------------------ Progress */
export function MealMeter({ p, size = 'md', legend = true, unit = 'meals' }: { p: RequestProgress; size?: 'sm' | 'md' | 'lg'; legend?: boolean; unit?: string }) {
  const pct = (n: number) => `${Math.min(100, (n / p.needed) * 100)}%`
  const label = `${fmtNum(p.delivered)} received, ${fmtNum(p.accepted)} accepted, ${fmtNum(p.awaitingReview)} awaiting review, ${fmtNum(p.remaining)} still needed — of ${fmtNum(p.needed)} ${unit}`
  return (
    <div>
      <div role="img" aria-label={label} className={cx('flex w-full overflow-hidden rounded-full bg-sunken', size === 'sm' ? 'h-2' : size === 'lg' ? 'h-4' : 'h-3')}>
        <span className="bg-evergreen transition-[width] duration-700 ease-out" style={{ width: pct(p.delivered) }} />
        <span className="bg-green-600 transition-[width] duration-700 ease-out" style={{ width: pct(p.accepted) }} />
        <span className="bg-green/35 transition-[width] duration-700 ease-out" style={{ width: pct(p.awaitingReview) }} />
      </div>
      {legend && (
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 t-caption" aria-hidden>
          <Key swatch="bg-evergreen" label="Received" n={p.delivered} />
          <Key swatch="bg-green-600" label="Accepted" n={p.accepted} />
          <Key swatch="bg-green/35" label="Awaiting review" n={p.awaitingReview} />
          <Key swatch="bg-sunken ring-1 ring-line-strong" label="Still needed" n={p.remaining} />
        </ul>
      )}
    </div>
  )
}
function Key({ swatch, label, n }: { swatch: string; label: string; n: number }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className={cx('inline-block size-2.5 rounded-full', swatch)} />
      {label} <b className="font-semibold text-ink tabular-nums">{fmtNum(n)}</b>
    </li>
  )
}

/** Signature visual: the request as a table of plates. Each plate = `per` meals. */
export function PlateTable({ p, per, compact, onDark }: { p: RequestProgress; per?: number; compact?: boolean; onDark?: boolean }) {
  const step = per ?? (p.needed <= 60 ? 5 : p.needed <= 160 ? 10 : p.needed <= 400 ? 20 : 50)
  const total = Math.max(1, Math.ceil(p.needed / step))
  const plates = Array.from({ length: total }, (_, i) => {
    const mealsBefore = i * step
    if (mealsBefore < p.delivered) return 'received'
    if (mealsBefore < p.delivered + p.accepted) return 'accepted'
    if (mealsBefore < p.delivered + p.accepted + p.awaitingReview) return 'pending'
    return 'empty'
  })
  return (
    <figure className={cx('rounded-[22px] p-3 sm:p-4', onDark ? 'bg-white/6 ring-1 ring-white/10' : 'bg-green-soft/60 ring-1 ring-green/10')}>
      <div className={cx('grid gap-1.5 sm:gap-2', compact ? 'grid-cols-10' : 'grid-cols-[repeat(auto-fill,minmax(22px,1fr))]')} aria-hidden>
        {plates.map((s, i) => (
          <span
            key={i}
            className={cx(
              'aspect-square rounded-full transition-all duration-500',
              s === 'received' && (onDark ? 'bg-on-dark' : 'bg-evergreen'),
              s === 'accepted' && (onDark ? 'bg-[#7fc6b3]' : 'bg-green'),
              s === 'pending' && (onDark ? 'ring-2 ring-inset ring-[#7fc6b3]' : 'bg-white ring-2 ring-inset ring-green'),
              s === 'empty' && (onDark ? 'border-2 border-dashed border-amber/70' : 'border-2 border-dashed border-amber-strong/80 bg-white'),
            )}
            style={{ transitionDelay: `${Math.min(i * 12, 400)}ms` }}
          />
        ))}
      </div>
      <figcaption className={cx('mt-2.5 t-caption', onDark && 'text-on-dark-2')}>Each place is {step} meals · filled: accepted · ring: pledged · dashed: still needed.</figcaption>
    </figure>
  )
}

/* ------------------------------------------------------------------ Forms */
export const inputCls =
  'w-full rounded-xl border-[1.5px] border-line bg-raised px-3.5 py-2.5 text-base text-ink placeholder:text-ink-3/80 min-h-12 transition-colors hover:border-line-strong focus:border-green focus:outline-none focus:ring-4 focus:ring-green/15 aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/15 disabled:bg-sunken'

export function Field({
  label,
  hint,
  error,
  optional,
  children,
  id: givenId,
}: {
  label: ReactNode
  hint?: ReactNode
  error?: string
  optional?: boolean
  id?: string
  children: (a: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode
}) {
  const auto = useId()
  const id = givenId ?? auto
  const hintId = hint ? id + '-h' : undefined
  const errId = error ? id + '-e' : undefined
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block t-label text-ink">
        {label} {optional ? <span className="font-normal text-ink-3">(optional)</span> : null}
      </label>
      {hint && (
        <p id={hintId} className="-mt-0.5 mb-2 t-small text-ink-3">
          {hint}
        </p>
      )}
      {children({ id, 'aria-describedby': [hintId, errId].filter(Boolean).join(' ') || undefined, 'aria-invalid': error ? true : undefined })}
      {error && <FieldError id={errId!}>{error}</FieldError>}
    </div>
  )
}
export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1.5 flex items-start gap-1.5 t-small font-medium text-danger">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {children}
    </p>
  )
}

/** Fieldset of chip-styled checkboxes or radios (real inputs, so keyboard + screen readers work natively). */
export function ChoiceGroup({
  legend,
  hint,
  options,
  value,
  onChange,
  multiple,
  error,
  name,
  columns,
}: {
  legend: string
  hint?: string
  options: { value: string; label: string; description?: string }[]
  value: string[] | string
  onChange: (v: string[] | string) => void
  multiple?: boolean
  error?: string
  name: string
  columns?: boolean
}) {
  const errId = useId()
  const selected = Array.isArray(value) ? value : [value]
  return (
    <fieldset aria-describedby={error ? errId : undefined}>
      <legend className="mb-1.5 t-label text-ink">{legend}</legend>
      {hint && <p className="-mt-0.5 mb-2 t-small text-ink-3">{hint}</p>}
      <div className={cx(columns ? 'grid gap-2 sm:grid-cols-2' : 'flex flex-wrap gap-2')}>
        {options.map((o) => {
          const on = selected.includes(o.value)
          return (
            <label
              key={o.value}
              className={cx(
                'group relative flex min-h-11 items-center gap-2.5 rounded-xl border-[1.5px] px-3.5 py-2 text-[15px] font-medium transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-amber-strong has-[:focus-visible]:outline-offset-2',
                on ? 'border-green bg-green-soft text-evergreen' : 'border-line bg-raised hover:border-line-strong',
                error && !on && 'border-danger/50',
              )}
            >
              <input
                type={multiple ? 'checkbox' : 'radio'}
                name={name}
                className="sr-only"
                checked={on}
                onChange={() => {
                  if (multiple) onChange(on ? selected.filter((x) => x !== o.value) : [...selected, o.value])
                  else onChange(o.value)
                }}
              />
              <span className={cx('grid size-5 shrink-0 place-items-center border-[1.5px] transition-colors', multiple ? 'rounded-md' : 'rounded-full', on ? 'border-green bg-green text-white' : 'border-line-strong bg-white')} aria-hidden>
                {on && (multiple ? <svg viewBox="0 0 16 16" className="size-3.5"><path d="M3 8.5 6.5 12 13 4.5" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg> : <span className="size-2 rounded-full bg-white" />)}
              </span>
              <span>
                {o.label}
                {o.description && <span className="block text-sm font-normal text-ink-3">{o.description}</span>}
              </span>
            </label>
          )
        })}
      </div>
      {error && <FieldError id={errId}>{error}</FieldError>}
    </fieldset>
  )
}

export function QuantityStepper({ id, value, onChange, max, step = 5, describedBy, invalid }: { id: string; value: string; onChange: (v: string) => void; max: number; step?: number; describedBy?: string; invalid?: boolean }) {
  const n = Number(value) || 0
  const set = (x: number) => onChange(String(Math.max(0, Math.min(max, x))))
  return (
    <div className="flex items-stretch gap-2">
      <IconButton type="button" label={`Decrease by ${step}`} onClick={() => set(n - step)} disabled={n <= 0} className="size-14 border-[1.5px] border-line bg-raised disabled:opacity-40">
        <Minus className="size-5" aria-hidden />
      </IconButton>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={1}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        className={cx(inputCls, 'h-14 max-w-36 text-center t-metric !text-3xl')}
      />
      <IconButton type="button" label={`Increase by ${step}`} onClick={() => set(n + step)} disabled={n >= max} className="size-14 border-[1.5px] border-line bg-raised disabled:opacity-40">
        <Plus className="size-5" aria-hidden />
      </IconButton>
    </div>
  )
}

/* ------------------------------------------------------------------ Feedback */
export function Callout({ tone = 'info', title, children, icon, action }: { tone?: 'info' | 'warning' | 'success' | 'danger' | 'neutral'; title?: ReactNode; children?: ReactNode; icon?: ReactNode; action?: ReactNode }) {
  const t = {
    info: 'bg-info-soft border-info/20 [&_.ic]:text-info',
    warning: 'bg-warning-soft border-warning/25 [&_.ic]:text-warning',
    success: 'bg-success-soft border-success/25 [&_.ic]:text-success',
    danger: 'bg-danger-soft border-danger/25 [&_.ic]:text-danger',
    neutral: 'bg-sunken border-line [&_.ic]:text-ink-2',
  }[tone]
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'danger' || tone === 'warning' ? AlertTriangle : Info
  return (
    <div className={cx('flex gap-3 rounded-2xl border p-4 text-[15px]', t)} role={tone === 'danger' ? 'alert' : undefined}>
      <span className="ic mt-0.5 shrink-0 [&>svg]:size-5">{icon ?? <Icon aria-hidden />}</span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold text-ink">{title}</p>}
        {children && <div className="text-ink-2">{children}</div>}
        {action && <div className="mt-3 flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  )
}

export function EmptyState({ art, icon, title, children, action, compact }: { art?: ArtKind; icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={cx('flex flex-col items-center rounded-3xl border border-dashed border-line-strong bg-surface/70 text-center', compact ? 'px-5 py-7' : 'px-6 py-10')}>
      {art ? (
        <div className="mb-4 h-24 w-32 overflow-hidden rounded-2xl" aria-hidden>
          <Art kind={art} decorative />
        </div>
      ) : (
        icon && (
          <div className="mb-3 grid size-12 place-items-center rounded-full bg-green-soft text-green [&>svg]:size-6" aria-hidden>
            {icon}
          </div>
        )
      )}
      <h3 className="t-h3 text-evergreen">{title}</h3>
      {children && <div className="mt-1.5 max-w-sm t-small text-ink-2">{children}</div>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}

export function SkeletonList({ rows = 3, card }: { rows?: number; card?: boolean }) {
  return (
    <div className={cx('grid gap-3', card && 'sm:grid-cols-2 lg:grid-cols-3')} role="status" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) =>
        card ? (
          <div key={i} className="surface overflow-hidden">
            <div className="skeleton aspect-[4/3] !rounded-none" />
            <div className="space-y-2.5 p-4">
              <div className="skeleton h-3 w-1/3" />
              <div className="skeleton h-5 w-4/5" />
              <div className="skeleton h-2 w-full" />
              <div className="skeleton h-3 w-1/2" />
            </div>
          </div>
        ) : (
          <div key={i} className="surface flex items-center gap-4 p-4">
            <div className="skeleton size-12 !rounded-xl" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-4 w-2/3" />
              <div className="skeleton h-3 w-1/2" />
            </div>
          </div>
        ),
      )}
    </div>
  )
}

/** Bottom sheet on phones, centred dialog on larger screens. Traps focus, closes on Escape, restores focus. */
export function Sheet({ open, onClose, title, children, footer, size = 'md' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; size?: 'md' | 'lg' }) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const el = ref.current
    const focusables = () => Array.from(el?.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])') ?? [])
    requestAnimationFrame(() => (focusables().find((f) => f.dataset.autofocus === 'true') ?? focusables()[1] ?? focusables()[0])?.focus())
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab') {
        const f = focusables()
        if (!f.length) return
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault()
          f[f.length - 1].focus()
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault()
          f[0].focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus?.()
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 animate-fade bg-evergreen/45 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cx(
          'relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-surface shadow-[var(--shadow-3)] animate-sheet sm:animate-rise sm:rounded-[28px]',
          size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-lg',
        )}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line-strong sm:hidden" aria-hidden />
        <div className="flex items-center justify-between gap-3 px-5 pt-3 pb-2 sm:px-6 sm:pt-5">
          <h2 id={titleId} className="t-h3 text-evergreen">
            {title}
          </h2>
          <IconButton label="Close" onClick={onClose} className="-me-2">
            <X className="size-5" aria-hidden />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-5 sm:px-6">{children}</div>
        {footer && <div className="border-t border-line bg-surface px-5 py-3.5 pb-safe sm:px-6">{footer}</div>}
      </div>
    </div>
  )
}

export function Toasts() {
  const { toasts, dismissToast } = useStore()
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(60px+env(safe-area-inset-top))] z-[70] flex flex-col items-center gap-2 px-3 lg:top-auto lg:bottom-6" aria-live="polite" role="status">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cx(
            'pointer-events-auto flex w-full max-w-md animate-rise items-start gap-3 rounded-2xl px-4 py-3 text-[15px] font-medium shadow-[var(--shadow-2)]',
            t.tone === 'error' ? 'bg-danger text-white' : t.tone === 'info' ? 'bg-ink text-white' : 'bg-evergreen text-on-dark',
          )}
        >
          {t.tone === 'error' ? <WifiOff className="mt-0.5 size-4.5 shrink-0" aria-hidden /> : <CheckCircle2 className="mt-0.5 size-4.5 shrink-0 text-amber" aria-hidden />}
          <span className="flex-1">{t.message}</span>
          {t.action && (
            <button
              onClick={() => {
                dismissToast(t.id)
                t.action!.run()
              }}
              className="-my-1 min-h-9 rounded-full bg-white/15 px-3 text-sm font-semibold hover:bg-white/25"
            >
              {t.action.label}
            </button>
          )}
          <button onClick={() => dismissToast(t.id)} className="-m-1.5 grid size-9 place-items-center rounded-full hover:bg-white/15" aria-label="Dismiss">
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  )
}

export function NetworkBanner() {
  const { online, showingCache, network } = useStore()
  if (online && !showingCache && network.speed === 'normal') return null
  return (
    <div role="status" className={cx('flex items-center justify-center gap-2 px-4 py-2 text-center text-sm font-medium', online ? 'bg-amber-soft text-amber-ink' : 'bg-ink text-white')}>
      {online ? <Truck className="size-4" aria-hidden /> : <WifiOff className="size-4" aria-hidden />}
      {!online
        ? 'You’re offline. You can still view saved requests and contributions; changes will need a connection.'
        : showingCache
          ? 'Showing saved data — reconnecting…'
          : 'Slow connection simulated — actions may take a few seconds.'}
    </div>
  )
}

export function Metric({ label, value, hint, tone = 'default', icon }: { label: string; value: number | string; hint?: ReactNode; tone?: 'default' | 'pledged' | 'accepted' | 'delivered'; icon?: ReactNode }) {
  const t = {
    default: 'bg-surface border-line',
    pledged: 'bg-amber-soft border-amber/40',
    accepted: 'bg-green-soft border-green/20',
    delivered: 'bg-evergreen border-evergreen text-on-dark',
  }[tone]
  return (
    <div className={cx('rounded-2xl border p-4', t)}>
      <p className={cx('flex items-center gap-1.5 t-label', tone === 'delivered' ? 'text-on-dark-2' : 'text-ink-2')}>
        {icon}
        {label}
      </p>
      <p className={cx('mt-1.5 t-metric text-[2.1rem]', tone === 'delivered' ? 'text-on-dark' : 'text-evergreen')}>{typeof value === 'number' ? fmtNum(value) : value}</p>
      {hint && <p className={cx('mt-1 t-caption', tone === 'delivered' && '!text-on-dark-2')}>{hint}</p>}
    </div>
  )
}

export function SectionHead({ title, action, id, children }: { title: ReactNode; action?: ReactNode; id?: string; children?: ReactNode }) {
  return (
    <div className="mb-3.5 flex items-end justify-between gap-3">
      <div>
        <h2 id={id} className="t-h2 text-evergreen">
          {title}
        </h2>
        {children && <p className="mt-1 t-small text-ink-3">{children}</p>}
      </div>
      {action}
    </div>
  )
}

export function ErrorSummary({ errors, title = 'Please fix the highlighted fields' }: { errors: string[]; title?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (errors.length) ref.current?.focus()
  }, [errors.length])
  if (!errors.length) return null
  return (
    <div ref={ref} tabIndex={-1} role="alert" className="rounded-2xl border border-danger/30 bg-danger-soft p-4">
      <p className="font-semibold text-danger">{title}</p>
      <ul className="mt-1 list-disc ps-5 text-[15px] text-ink-2">
        {errors.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
    </div>
  )
}
