import { CalendarDays, Clock, MapPin, ArrowRight } from 'lucide-react'
import type { MealRequest } from '../lib/types.ts'
import { progressOf } from '../lib/domain.ts'
import { useStore } from '../lib/store.tsx'
import { fmtDate, fmtNum, fmtTime } from '../lib/format.ts'
import { todayIso } from '../lib/seed.ts'
import { href } from '../lib/router.tsx'
import { Badge, Card, MealMeter, RequestBadge, VerifiedBadge } from './ui.tsx'

export function RequestCard({ req, compact }: { req: MealRequest; compact?: boolean }) {
  const { state } = useStore()
  const org = state.organizations.find((o) => o.id === req.orgId)!
  const p = progressOf(state, req)
  const today = todayIso()
  return (
    <Card as="article" className="group relative flex flex-col p-5 transition-shadow hover:shadow-[0_6px_24px_-12px_rgba(21,59,51,0.35)]">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <VerifiedBadge org={org} />
        <RequestBadge status={p.status} />
        {req.isDemo && <Badge tone="neutral">Sample</Badge>}
      </div>
      <p className="text-sm font-semibold text-muted">{org.name}</p>
      <h3 className="mt-0.5 text-xl font-semibold">
        <a href={href(`/r/${req.id}`)} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none">
          {req.title}
        </a>
      </h3>

      <div className="my-4 flex items-baseline gap-2">
        <span className="font-display text-4xl font-semibold text-evergreen tabular-nums">{fmtNum(p.remaining)}</span>
        <span className="text-sm text-muted">
          of {fmtNum(p.needed)} {req.mealType === 'Dates & water' ? 'packs' : 'meals'} still needed
        </span>
      </div>
      <MealMeter p={p} size="sm" showLegend={!compact} />

      <dl className="mt-4 grid gap-1.5 text-sm text-ink/85">
        <div className="flex items-center gap-2">
          <dt className="sr-only">Date</dt>
          <CalendarDays className="size-4 text-green" aria-hidden />
          <dd>{fmtDate(req.date, today)}</dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="sr-only">Handover window</dt>
          <Clock className="size-4 text-green" aria-hidden />
          <dd>
            {fmtTime(req.windowStart)}–{fmtTime(req.windowEnd)} · {req.handover}
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="sr-only">Area</dt>
          <MapPin className="size-4 text-green" aria-hidden />
          <dd>{req.area}</dd>
        </div>
      </dl>

      {!compact && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          <Badge tone="neutral">{req.mealType}</Badge>
          {req.requirements.map((r) => (
            <Badge key={r} tone="neutral">
              {r}
            </Badge>
          ))}
        </div>
      )}
      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-green group-hover:underline">
        {p.remaining > 0 ? 'View & contribute' : 'View request'} <ArrowRight className="size-4" aria-hidden />
      </span>
    </Card>
  )
}
