import { Building2, HandHeart, ArrowRight, LogOut } from 'lucide-react'
import { useStore } from '../lib/store.tsx'
import { navigate } from '../lib/router.tsx'
import { DEMO_PEOPLE } from '../lib/seed.ts'
import { Badge, Button, Callout, Card, PageHeader, VerifiedBadge, cx } from '../components/ui.tsx'

export default function Demo() {
  const { state, session, setSession, toast } = useStore()

  const pick = (role: 'organization' | 'donor', actorId: string, name: string) => {
    setSession({ role, actorId })
    toast(`Signed in as ${name} (demo).`, 'info')
    navigate(role === 'organization' ? '/org' : '/explore')
  }

  const Option = ({ id, name, sub, role, extra }: { id: string; name: string; sub: string; role: 'organization' | 'donor'; extra?: React.ReactNode }) => {
    const current = session?.actorId === id
    return (
      <li>
        <button
          onClick={() => pick(role, id, name)}
          className={cx(
            'flex min-h-16 w-full items-center gap-4 rounded-xl border bg-white p-4 text-left transition-colors hover:border-green hover:bg-green-tint/40',
            current ? 'border-green ring-2 ring-green/20' : 'border-line',
          )}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-cream-200 font-display font-semibold text-evergreen" aria-hidden>
            {name[0]}
          </span>
          <span className="flex-1">
            <span className="block font-semibold">{name}</span>
            <span className="block text-sm text-muted">{sub}</span>
            {extra && <span className="mt-1.5 block">{extra}</span>}
          </span>
          {current ? <Badge tone="green">Current</Badge> : <ArrowRight className="size-5 text-green" aria-hidden />}
        </button>
      </li>
    )
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader eyebrow="Demo access" title="Choose who you want to be">
        Pick an account to try Sufra. There are no passwords or email checks. Switch accounts at any time from the top-right
        button.
      </PageHeader>
      <div className="mb-6">
        <Callout tone="amber" title="Testing tip">
          Open Sufra in two browser tabs: one as <strong>Al-Noor Community Masjid</strong>, one as <strong>Ayesha Khan</strong>. Changes
          sync between tabs straight away. Data is saved in this browser only and can be reset from the top bar.
        </Callout>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Card as="section" className="p-5">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Building2 className="size-5 text-green" aria-hidden /> Organization coordinator
          </h2>
          <p className="mt-1 mb-4 text-sm text-muted">Post meal needs, review pledges, confirm deliveries.</p>
          <ul className="grid gap-2.5">
            {state.organizations.map((o) => (
              <Option key={o.id} id={o.id} name={o.name} role="organization" sub={DEMO_PEOPLE[o.id]} extra={<VerifiedBadge org={o} />} />
            ))}
          </ul>
        </Card>
        <Card as="section" className="p-5">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <HandHeart className="size-5 text-green" aria-hidden /> Food donor
          </h2>
          <p className="mt-1 mb-4 text-sm text-muted">Find needs, pledge meals, track what happens to them.</p>
          <ul className="grid gap-2.5">
            {state.donors.map((d) => (
              <Option key={d.id} id={d.id} name={d.name} role="donor" sub={`${d.kind} · ${DEMO_PEOPLE[d.id]}`} />
            ))}
          </ul>
        </Card>
      </div>
      {session && (
        <div className="mt-6 text-center">
          <Button
            variant="ghost"
            onClick={() => {
              setSession(null)
              toast('Signed out of the demo.', 'info')
              navigate('/')
            }}
          >
            <LogOut className="size-4" aria-hidden /> Sign out
          </Button>
        </div>
      )}
    </div>
  )
}
