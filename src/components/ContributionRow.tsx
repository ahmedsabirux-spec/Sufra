import { ChevronRight } from 'lucide-react'
import type { Contribution } from '../lib/types.ts'
import { useStore } from '../lib/store.tsx'
import { fmtAgo, fmtNum, fmtTime } from '../lib/format.ts'
import { href } from '../lib/router.tsx'
import { ContributionBadge } from './ui.tsx'

export function ContributionRow({ c, show = 'donor' }: { c: Contribution; show?: 'donor' | 'request' }) {
  const { state } = useStore()
  const donor = state.donors.find((d) => d.id === c.donorId)
  const req = state.requests.find((r) => r.id === c.requestId)
  const org = req && state.organizations.find((o) => o.id === req.orgId)
  const last = c.history[c.history.length - 1]
  return (
    <li className="min-w-0">
      <a
        href={href(`/c/${c.id}`)}
        className="flex min-h-16 items-center gap-4 rounded-xl border border-line bg-white p-4 transition-colors hover:border-green/50 hover:bg-green-tint/30"
      >
        <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-cream-200 text-center leading-none">
          <span className="font-display text-lg font-semibold text-evergreen tabular-nums">{fmtNum(c.quantity)}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">meals</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-semibold">{show === 'donor' ? donor?.name : req?.title}</p>
            <ContributionBadge status={c.status} />
          </div>
          <p className="truncate text-sm text-muted">
            {show === 'donor' ? `${donor?.kind} · ${c.foodDescription}` : `${org?.name} · ${c.foodDescription}`}
          </p>
          <p className="text-xs text-muted">
            Handover {fmtTime(c.arrivalTime)} · updated {fmtAgo(last.at)}
          </p>
        </div>
        <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
      </a>
    </li>
  )
}
