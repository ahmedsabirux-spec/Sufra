import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal, LocateFixed, X, Flame } from 'lucide-react'
import { useStore } from '../lib/store.tsx'
import { progressOf, addDaysIso } from '../lib/domain.ts'
import { coordsFor, todayIso } from '../lib/seed.ts'
import type { MealType } from '../lib/types.ts'
import { MealCard } from './cards.tsx'
import { Badge, Button, ChoiceGroup, EmptyState, Sheet, SkeletonList, cx, inputCls } from './ui.tsx'

const TYPES: MealType[] = ['Packed iftar box', 'Hot meal (bulk)', 'Dates & water', 'Fruit & snacks']
type When = 'any' | 'today' | 'tomorrow' | 'week'
type Sort = 'soonest' | 'most' | 'nearly' | 'near'

export function ExploreView({ base }: { base: '' | '/app' }) {
  const { state, loading } = useStore()
  const today = todayIso()
  const [q, setQ] = useState('')
  const [when, setWhen] = useState<When>('any')
  const [urgent, setUrgent] = useState(false)
  const [types, setTypes] = useState<string[]>([])
  const [areas, setAreas] = useState<string[]>([])
  const [includeFull, setIncludeFull] = useState(false)
  const [sort, setSort] = useState<Sort>('soonest')
  const [drawer, setDrawer] = useState(false)
  const [geo, setGeo] = useState<{ state: 'idle' | 'asking' | 'ok' | 'denied' | 'unavailable'; at?: [number, number] }>({ state: 'idle' })

  const visible = state.requests.filter((r) => {
    const s = progressOf(state, r, today).status
    return s === 'open' || (includeFull && (s === 'fully-pledged' || s === 'fulfilled'))
  })
  const allAreas = useMemo(() => [...new Set(visible.map((r) => r.area.split(',')[0].replace(/ (Markaz|Park)$/, '')))].sort(), [visible])

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    const end = when === 'today' ? today : when === 'tomorrow' ? addDaysIso(today, 1) : when === 'week' ? addDaysIso(today, 7) : '9999'
    const start = when === 'tomorrow' ? addDaysIso(today, 1) : today
    const dist = (area: string) => {
      const c = coordsFor(area)
      if (!c || !geo.at) return 1e9
      return Math.hypot(c[0] - geo.at[0], c[1] - geo.at[1])
    }
    return visible
      .map((r) => ({ r, p: progressOf(state, r, today), org: state.organizations.find((o) => o.id === r.orgId)! }))
      .filter(({ r }) => r.date >= start && r.date <= end)
      .filter(({ p }) => !urgent || p.urgent)
      .filter(({ r }) => !types.length || types.includes(r.mealType))
      .filter(({ r }) => !areas.length || areas.some((a) => r.area.startsWith(a)))
      .filter(({ r, org }) => !term || [r.title, r.area, org.name, r.notes, r.mealType].join(' ').toLowerCase().includes(term))
      .sort((a, b) => {
        if (sort === 'most') return b.p.remaining - a.p.remaining
        if (sort === 'nearly') return a.p.remaining / a.p.needed - b.p.remaining / b.p.needed
        if (sort === 'near') return dist(a.r.area) - dist(b.r.area)
        return a.r.date.localeCompare(b.r.date) || a.r.windowStart.localeCompare(b.r.windowStart)
      })
  }, [visible, state, today, q, when, urgent, types, areas, sort, geo.at])

  const activeFilters = types.length + areas.length + (includeFull ? 1 : 0)
  const anything = q || when !== 'any' || urgent || activeFilters
  const clear = () => {
    setQ('')
    setWhen('any')
    setUrgent(false)
    setTypes([])
    setAreas([])
    setIncludeFull(false)
  }

  const nearMe = () => {
    if (!('geolocation' in navigator)) return setGeo({ state: 'unavailable' })
    setGeo({ state: 'asking' })
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo({ state: 'ok', at: [pos.coords.latitude, pos.coords.longitude] })
        setSort('near')
      },
      () => setGeo({ state: 'denied' }),
      { timeout: 8000, maximumAge: 600000 },
    )
  }

  const chip = (on: boolean) =>
    cx('inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-[1.5px] px-4 text-[15px] font-medium transition-colors', on ? 'border-evergreen bg-evergreen text-on-dark' : 'border-line bg-surface text-ink hover:border-line-strong')

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="explore-q" className="sr-only">
            Search requests by area, organization or food
          </label>
          <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-ink-3" aria-hidden />
          <input id="explore-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search G-9, biryani, Al-Noor…" className={cx(inputCls, 'h-13 rounded-full ps-12')} />
        </div>
        <div className="flex min-w-0 gap-2 sm:shrink-0">
          <label className="sr-only" htmlFor="explore-sort">
            Sort by
          </label>
          <select id="explore-sort" value={sort} onChange={(e) => (e.target.value === 'near' && geo.state !== 'ok' ? nearMe() : setSort(e.target.value as Sort))} className={cx(inputCls, 'h-13 !w-auto min-w-0 flex-1 rounded-full sm:flex-none')}>
            <option value="soonest">Soonest first</option>
            <option value="most">Most meals needed</option>
            <option value="nearly">Nearly complete</option>
            <option value="near">Nearest to me</option>
          </select>
          <Button variant="secondary" onClick={() => setDrawer(true)} className="h-13 shrink-0" aria-haspopup="dialog">
            <SlidersHorizontal className="size-4.5" aria-hidden /> Filters
            {activeFilters > 0 && <span className="grid size-6 place-items-center rounded-full bg-green text-xs text-white">{activeFilters}</span>}
          </Button>
        </div>
      </div>

      <div className="scroll-x mt-3 flex gap-2 pb-1" role="group" aria-label="When">
        {(
          [
            ['any', 'Any day'],
            ['today', 'Today'],
            ['tomorrow', 'Tomorrow'],
            ['week', 'Next 7 days'],
          ] as [When, string][]
        ).map(([k, l]) => (
          <button key={k} onClick={() => setWhen(k)} aria-pressed={when === k} className={chip(when === k)}>
            {l}
          </button>
        ))}
        <button onClick={() => setUrgent(!urgent)} aria-pressed={urgent} className={chip(urgent)}>
          <Flame className="size-4" aria-hidden /> Urgent
        </button>
        <button onClick={nearMe} className={chip(geo.state === 'ok')} aria-pressed={geo.state === 'ok'}>
          <LocateFixed className="size-4" aria-hidden /> {geo.state === 'asking' ? 'Locating…' : 'Near me'}
        </button>
      </div>

      {(geo.state === 'denied' || geo.state === 'unavailable') && (
        <div className="mt-3 flex items-start justify-between gap-3 rounded-2xl bg-warning-soft p-3.5 t-small text-ink-2" role="status">
          <span>
            <b className="text-ink">Location {geo.state === 'denied' ? 'permission was denied' : 'isn’t available here'}.</b> Choose your area in Filters instead — Sufra only needs a general sector, never your address.
          </span>
          <button onClick={() => setDrawer(true)} className="shrink-0 font-semibold text-green underline">
            Choose area
          </button>
        </div>
      )}

      <div className="mt-5 mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="t-small text-ink-2" aria-live="polite">
          <b className="text-ink">{list.length}</b> {list.length === 1 ? 'request' : 'requests'}
          {geo.state === 'ok' && sort === 'near' && ' · sorted by approximate distance'}
        </p>
        {anything ? (
          <button onClick={clear} className="inline-flex min-h-10 items-center gap-1 rounded-full px-3 t-label text-green hover:bg-green-soft">
            <X className="size-4" aria-hidden /> Clear all
          </button>
        ) : null}
      </div>

      {loading ? (
        <SkeletonList rows={3} card />
      ) : list.length ? (
        <div className="stagger grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map(({ r }) => (
            <MealCard key={r.id} req={r} to={`${base}/r/${r.id}`} />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState art="table" title="Every table is covered right now" action={<Button variant="secondary" onClick={() => setIncludeFull(true)}>Show fully pledged requests</Button>}>
          No organization needs meals at the moment. New needs usually appear in the afternoon before iftar.
        </EmptyState>
      ) : (
        <EmptyState art="dates" title="No requests match those filters" action={<Button variant="secondary" onClick={clear}>Clear all filters</Button>}>
          Try another day or area, or include requests that are already fully pledged.
        </EmptyState>
      )}

      <Sheet
        open={drawer}
        onClose={() => setDrawer(false)}
        title="Filters"
        footer={
          <div className="flex gap-2">
            <Button variant="quiet" onClick={() => { setTypes([]); setAreas([]); setIncludeFull(false) }}>
              Reset
            </Button>
            <Button className="flex-1" onClick={() => setDrawer(false)}>
              Show {list.length} {list.length === 1 ? 'request' : 'requests'}
            </Button>
          </div>
        }
      >
        <div className="grid gap-6">
          <ChoiceGroup name="types" legend="Meal type" multiple options={TYPES.map((t) => ({ value: t, label: t }))} value={types} onChange={(v) => setTypes(v as string[])} />
          <ChoiceGroup name="areas" legend="Area" hint="General service areas only." multiple options={allAreas.map((a) => ({ value: a, label: a }))} value={areas} onChange={(v) => setAreas(v as string[])} />
          <ChoiceGroup
            name="availability"
            legend="Availability"
            options={[
              { value: 'open', label: 'Still needs meals' },
              { value: 'all', label: 'Include fully pledged' },
            ]}
            value={includeFull ? 'all' : 'open'}
            onChange={(v) => setIncludeFull(v === 'all')}
          />
          {activeFilters > 0 && (
            <p className="t-small text-ink-3">
              Active: {[...types, ...areas, includeFull ? 'fully pledged included' : ''].filter(Boolean).map((x) => <Badge key={x} className="me-1">{x}</Badge>)}
            </p>
          )}
        </div>
      </Sheet>
    </div>
  )
}
