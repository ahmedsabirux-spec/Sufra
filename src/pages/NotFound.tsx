import { MapPinOff } from 'lucide-react'
import { href } from '../lib/router.tsx'
import { EmptyState, LinkButton } from '../components/ui.tsx'

export default function NotFound({ what = 'page' }: { what?: string }) {
  return (
    <EmptyState
      icon={<MapPinOff className="size-6" />}
      title={`We couldn’t find that ${what}`}
      action={
        <LinkButton href={href('/explore')} variant="primary">
          Explore meal needs
        </LinkButton>
      }
    >
      It may have been removed, or the demo data was reset in this browser.
    </EmptyState>
  )
}
