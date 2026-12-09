import { UserRound } from 'lucide-react'
import { href } from '../lib/router.tsx'
import { EmptyState, LinkButton } from '../components/ui.tsx'

export function NeedsRole({ role }: { role: 'organization' | 'donor' }) {
  return (
    <EmptyState
      icon={<UserRound className="size-6" />}
      title={role === 'organization' ? 'Sign in as an organization' : 'Sign in as a donor'}
      action={<LinkButton href={href('/demo')}>Choose a demo account</LinkButton>}
    >
      {role === 'organization' ? 'This page is for masjid, charity and kitchen coordinators.' : 'This page shows the meals you’ve pledged and what happened to them.'}
    </EmptyState>
  )
}
