import { useId, type ReactNode, type ButtonHTMLAttributes, type AnchorHTMLAttributes } from 'react'
import { BadgeCheck, CircleDashed, X, CheckCircle2, Info, AlertTriangle } from 'lucide-react'
import type { ContributionStatus, Organization } from '../lib/types.ts'
import type { RequestProgress, RequestStatus } from '../lib/domain.ts'
import { fmtNum } from '../lib/format.ts'
import { useStore } from '../lib/store.tsx'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

// ---------- Buttons ----------
type Variant = 'primary' | 'amber' | 'outline' | 'ghost' | 'danger'
const base =
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 min-h-11 px-4 text-[15px] whitespace-nowrap'
const variants: Record<Variant, string> = {
  primary: 'bg-green text-white hover:bg-evergreen',
  amber: 'bg-amber text-ink hover:bg-[#DD9A35]',
  outline: 'border border-green/40 text-green bg-paper hover:bg-green-tint',
  ghost: 'text-green hover:bg-green-tint',
  danger: 'border border-danger/40 text-danger bg-paper hover:bg-danger-tint',
}
export function Button({ variant = 'primary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button {...p} className={cx(base, variants[variant], className)} />
}
export function LinkButton({ variant = 'primary', className, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant }) {
  return <a {...p} className={cx(base, variants[variant], className)} />
}

// ---------- Surfaces ----------
export function Card({ children, className, as: As = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article' | 'li' }) {
  return <As className={cx('rounded-2xl border border-line bg-paper shadow-[0_1px_0_rgba(21,59,51,0.04)]', className)}>{children}</As>
}

export function PageHeader({ eyebrow, title, children, actions }: { eyebrow?: string; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="mb-1 text-sm font-semibold uppercase tracking-wider text-amber-ink">{eyebrow}</p>}
        <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
        {children && <div className="mt-2 max-w-2xl text-muted">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Stat({ label, value, hint, tone = 'default' }: { label: string; value: number | string; hint?: string; tone?: 'default' | 'verified' | 'pending' }) {
  return (
    <div
      className={cx(
        'rounded-2xl border p-4',
        tone === 'verified' ? 'border-green/30 bg-green-tint' : tone === 'pending' ? 'border-amber/50 bg-amber-tint' : 'border-line bg-paper',
      )}
    >
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold text-evergreen tabular-nums">{typeof value === 'number' ? fmtNum(value) : value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  )
}

export function EmptyState({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-paper/60 px-6 py-10 text-center">
      <div className="mb-3 grid size-12 place-items-center rounded-full bg-green-tint text-green" aria-hidden>
        {icon}
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {children && <div className="mt-1 max-w-sm text-sm text-muted">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

// ---------- Badges ----------
export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'green' | 'amber' | 'danger' | 'info' | 'solid'; className?: string }) {
  const tones = {
    neutral: 'bg-cream-200 text-ink',
    green: 'bg-green-tint text-green',
    amber: 'bg-amber-tint text-amber-ink',
    danger: 'bg-danger-tint text-danger',
    info: 'bg-info-tint text-info',
    solid: 'bg-green text-white',
  }
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', tones[tone], className)}>
      {children}
    </span>
  )
}

export function VerifiedBadge({ org, withNote }: { org: Organization; withNote?: boolean }) {
  const verified = org.verification === 'verified'
  return (
    <span className="inline-flex flex-col items-start">
      {verified ? (
        <Badge tone="green">
          <BadgeCheck className="size-3.5" aria-hidden /> Verified {org.kind.toLowerCase()}
        </Badge>
      ) : (
        <Badge tone="amber">
          <CircleDashed className="size-3.5" aria-hidden /> Verification pending
        </Badge>
      )}
      {withNote && <span className="mt-1 text-xs text-muted">{org.verifiedNote}</span>}
    </span>
  )
}

export const CONTRIBUTION_LABEL: Record<ContributionStatus, { label: string; tone: Parameters<typeof Badge>[0]['tone']; help: string }> = {
  pending: { label: 'Awaiting review', tone: 'amber', help: 'The organization hasn’t responded yet.' },
  clarification: { label: 'Question asked', tone: 'info', help: 'The organization needs more detail before accepting.' },
  accepted: { label: 'Accepted', tone: 'green', help: 'Confirmed by the organization. Hand over the food at the agreed time.' },
  completed: { label: 'Delivered', tone: 'solid', help: 'The organization confirmed it received the food.' },
  declined: { label: 'Declined', tone: 'danger', help: 'The organization couldn’t take this contribution.' },
  cancelled: { label: 'Cancelled', tone: 'neutral', help: 'This contribution was withdrawn.' },
}
export function ContributionBadge({ status }: { status: ContributionStatus }) {
  const s = CONTRIBUTION_LABEL[status]
  return <Badge tone={s.tone}>{s.label}</Badge>
}

const REQUEST_LABEL: Record<RequestStatus, { label: string; tone: Parameters<typeof Badge>[0]['tone'] }> = {
  open: { label: 'Open', tone: 'amber' },
  'fully-pledged': { label: 'Fully pledged', tone: 'info' },
  fulfilled: { label: 'Fulfilled', tone: 'green' },
  delivered: { label: 'All delivered', tone: 'solid' },
  closed: { label: 'Closed', tone: 'neutral' },
}
export function RequestBadge({ status }: { status: RequestStatus }) {
  const s = REQUEST_LABEL[status]
  return <Badge tone={s.tone}>{s.label}</Badge>
}

// ---------- Progress: the signature "meals on the table" meter ----------
export function MealMeter({ p, size = 'md', showLegend = true }: { p: RequestProgress; size?: 'sm' | 'md'; showLegend?: boolean }) {
  const pct = (n: number) => `${(n / p.needed) * 100}%`
  const label = `${fmtNum(p.delivered)} delivered, ${fmtNum(p.accepted)} accepted, ${fmtNum(p.awaitingReview)} awaiting review, ${fmtNum(p.remaining)} still needed, out of ${fmtNum(p.needed)} meals`
  return (
    <div>
      <div
        role="img"
        aria-label={label}
        className={cx('flex w-full overflow-hidden rounded-full bg-cream-200 ring-1 ring-line ring-inset', size === 'sm' ? 'h-2.5' : 'h-3.5')}
      >
        <span className="bg-evergreen transition-[width] duration-500" style={{ width: pct(p.delivered) }} />
        <span className="bg-green-600 transition-[width] duration-500" style={{ width: pct(p.accepted) }} />
        <span className="hatch transition-[width] duration-500" style={{ width: pct(p.awaitingReview) }} />
      </div>
      {showLegend && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-hidden>
          <Legend swatch="bg-evergreen" label="Delivered" n={p.delivered} />
          <Legend swatch="bg-green-600" label="Accepted" n={p.accepted} />
          <Legend swatch="hatch" label="Awaiting review" n={p.awaitingReview} />
          <Legend swatch="bg-cream-200 ring-1 ring-line" label="Still needed" n={p.remaining} />
        </ul>
      )}
    </div>
  )
}
function Legend({ swatch, label, n }: { swatch: string; label: string; n: number }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className={cx('inline-block size-2.5 rounded-full', swatch)} />
      {label} <span className="font-semibold text-ink tabular-nums">{fmtNum(n)}</span>
    </li>
  )
}

// ---------- Forms ----------
export const inputCls =
  'w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-base text-ink placeholder:text-muted/70 min-h-11 transition-colors hover:border-green/40 focus:border-green focus:outline-none focus:ring-2 focus:ring-green/25 aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/20'

export function Field({
  label,
  hint,
  error,
  children,
  optional,
}: {
  label: string
  hint?: string
  error?: string
  optional?: boolean
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode
}) {
  const id = useId()
  const hintId = hint ? id + '-hint' : undefined
  const errId = error ? id + '-err' : undefined
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label} {optional && <span className="font-normal text-muted">(optional)</span>}
      </label>
      {children({ id, 'aria-describedby': [hintId, errId].filter(Boolean).join(' ') || undefined, 'aria-invalid': !!error || undefined })}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> {error}
        </p>
      )}
    </div>
  )
}

export function Callout({ tone = 'info', title, children }: { tone?: 'info' | 'amber' | 'green' | 'danger'; title?: string; children: ReactNode }) {
  const t = {
    info: 'bg-info-tint text-info border-info/20',
    amber: 'bg-amber-tint text-amber-ink border-amber/40',
    green: 'bg-green-tint text-green border-green/25',
    danger: 'bg-danger-tint text-danger border-danger/25',
  }[tone]
  const Icon = tone === 'green' ? CheckCircle2 : tone === 'danger' || tone === 'amber' ? AlertTriangle : Info
  return (
    <div className={cx('flex gap-3 rounded-xl border p-3.5 text-sm', t)}>
      <Icon className="mt-0.5 size-4.5 shrink-0" aria-hidden />
      <div>
        {title && <p className="font-semibold">{title}</p>}
        <div className="text-ink/85">{children}</div>
      </div>
    </div>
  )
}

// ---------- Toasts ----------
export function Toasts() {
  const { toasts, dismissToast } = useStore()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cx(
            'animate-rise pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-lg',
            t.tone === 'error' ? 'bg-danger text-white' : 'bg-evergreen text-cream',
          )}
        >
          {t.tone === 'error' ? <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-amber" aria-hidden />}
          <span className="flex-1">{t.message}</span>
          <button onClick={() => dismissToast(t.id)} className="-m-1 grid size-8 place-items-center rounded-lg hover:bg-white/10" aria-label="Dismiss notification">
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  )
}
