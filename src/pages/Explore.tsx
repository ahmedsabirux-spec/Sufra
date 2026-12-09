import { useMemo, useState } from 'react'
import { SearchX, Search } from 'lucide-react'
import { useStore } from '../lib/store.tsx'
import { isOpenForPledges, progressOf } from '../lib/domain.ts'
import { todayIso } from '../lib/seed.ts'
import { RequestCard } from '../components/RequestCard.tsx'
import { Button, EmptyState, PageHeader, cx, inputCls } from '../components/ui.tsx'
import type { MealType } from '../lib/types.ts'

const TYPES: (MealType | 'All')[] = ['All', 'Packed iftar box', 'Hot meal (bulk)', 'Dates & water', 'Fruit & snacks']

export default function Explore() {
  const { state } = useStore()
  const today = todayIso()
  const [type, setType] = useState<(typeof TYPES)[number]>('All')
  const [q, setQ] = useState('')
  const [showAll, setShowAll] = useState(false)

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    return state.requests
      .filter((r) => r.date >= today)
      .filter((r) => showAll || isOpenForPledges(state, r, today))
      .filter((r) => type === 'All' || r.mealType === type)
      .filter((r) => {
        if (!term) return true
        const org = state.organizations.find((o) => o.id === r.orgId)!
        return [r.title, r.area, org.name, r.notes].join(' ').toLowerCase().includes(term)
      })
      .sort((a, b) => a.date.localeCompare(b.date) || progressOf(state, b).remaining - progressOf(state, a).remaining)
  }, [state, today, type, q, showAll])

  return (
    <div>
      <PageHeader eyebrow="Explore" title="Iftar meals needed">
        Each card is a need posted by a community organization. Give the full amount or part of it.
      </PageHeader>

      <div className="mb-6 grid gap-3">
        <div className="relative max-w-md">
          <label htmlFor="q" className="sr-only">
            Search by area, organization or request
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted" aria-hidden />
          <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search area or organization, e.g. G-9" className={cx(inputCls, 'pl-10')} />
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by meal type">
          {TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              aria-pressed={type === t}
              className={cx(
                'min-h-10 rounded-full border px-3.5 text-sm font-semibold transition-colors',
                type === t ? 'border-green bg-green text-white' : 'border-line bg-paper text-ink hover:border-green/50',
              )}
            >
              {t}
            </button>
          ))}
          <label className="ml-auto inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="size-4.5 accent-[#1F5D4E]" />
            Show fully pledged too
          </label>
        </div>
      </div>

      <p className="mb-3 text-sm text-muted" aria-live="polite">
        {list.length} {list.length === 1 ? 'request' : 'requests'}
      </p>
      {list.length ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {list.map((r) => (
            <RequestCard key={r.id} req={r} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<SearchX className="size-6" />}
          title="No open requests match"
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQ('')
                setType('All')
                setShowAll(true)
              }}
            >
              Clear filters
            </Button>
          }
        >
          Try another area or meal type, or include requests that are already fully pledged.
        </EmptyState>
      )}
    </div>
  )
}
